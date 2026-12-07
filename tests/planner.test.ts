import { describe, expect, it } from "vitest";

import {
  addDays,
  formatPlanRange,
  formatShortDate,
  isDateInPlan,
  isIsoDate,
  planDates,
  planEndDate,
  planLength,
  rangesOverlap,
} from "@/lib/planner/dates";
import { addMealSchema, createPlanSchema, moveMealSchema } from "@/lib/validation/meal-plan";

const WEEK = { start_date: "2026-12-07", end_date: "2026-12-13" };
const RECIPE = "11111111-0000-4000-a000-000000000001";

describe("planner dates", () => {
  it("accepts the plan's first and last day and rejects one day outside either end", () => {
    expect(isDateInPlan("2026-12-07", WEEK)).toBe(true);
    expect(isDateInPlan("2026-12-13", WEEK)).toBe(true);
    expect(isDateInPlan("2026-12-06", WEEK)).toBe(false);
    expect(isDateInPlan("2026-12-14", WEEK)).toBe(false);
  });

  it("only accepts real calendar dates", () => {
    expect(isIsoDate("2026-12-07")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-12-7")).toBe(false);
    expect(isIsoDate("07/12/2026")).toBe(false);
    expect(isDateInPlan("2026-12-1x", WEEK)).toBe(false);
  });

  it("computes the end date and length across months, years and leap days", () => {
    expect(planEndDate("2026-12-07", 7)).toBe("2026-12-13");
    expect(planEndDate("2026-12-28", 7)).toBe("2027-01-03");
    expect(planEndDate("2028-02-26", 7)).toBe("2028-03-03");
    expect(planEndDate("2026-12-07", 1)).toBe("2026-12-07");
    expect(planLength("2026-12-28", "2027-01-03")).toBe(7);
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  });

  it("lists every day of a plan in order", () => {
    expect(planDates(WEEK.start_date, WEEK.end_date)).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ]);
  });

  it("treats ranges sharing a single day as overlapping, adjacent ranges as not", () => {
    expect(rangesOverlap(WEEK, { start_date: "2026-12-13", end_date: "2026-12-19" })).toBe(true);
    expect(rangesOverlap(WEEK, { start_date: "2026-12-14", end_date: "2026-12-20" })).toBe(false);
    expect(rangesOverlap(WEEK, { start_date: "2026-12-01", end_date: "2026-12-06" })).toBe(false);
  });

  it("formats dates in UTC so the day never shifts", () => {
    expect(formatShortDate("2026-12-07")).toBe("Mon 7 Dec");
    expect(formatPlanRange(WEEK)).toBe("Mon 7 Dec – Sun 13 Dec");
    expect(formatPlanRange({ start_date: "2026-12-07", end_date: "2026-12-07" })).toBe("Mon 7 Dec");
  });
});

describe("createPlanSchema", () => {
  const valid = { title: "", startDate: "2026-12-07", days: "7", weeklyBudget: "" };

  it("accepts a week with an optional budget", () => {
    expect(createPlanSchema.parse(valid)).toEqual({
      title: null,
      startDate: "2026-12-07",
      days: 7,
      weeklyBudget: null,
    });
    expect(createPlanSchema.parse({ ...valid, weeklyBudget: "75.50" }).weeklyBudget).toBe(75.5);
  });

  it.each([
    ["0 days", { days: "0" }, "days"],
    ["8 days", { days: "8" }, "days"],
    ["no start date", { startDate: "" }, "startDate"],
    ["an impossible date", { startDate: "2026-02-30" }, "startDate"],
    ["a negative budget", { weeklyBudget: "-5" }, "weeklyBudget"],
  ])("rejects %s", (_label, change, field) => {
    const result = createPlanSchema.safeParse({ ...valid, ...change });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });

  it("does not accept an owner id", () => {
    expect(createPlanSchema.safeParse({ ...valid, ownerId: "x" }).success).toBe(false);
  });
});

describe("addMealSchema and moveMealSchema", () => {
  const meal = { recipeId: RECIPE, date: "2026-12-07", mealType: "dinner", servings: "" };

  it("accepts the plan's first and last day; servings default to null (the recipe's)", () => {
    expect(addMealSchema(WEEK).parse(meal)).toEqual({ ...meal, servings: null });
    expect(addMealSchema(WEEK).parse({ ...meal, date: "2026-12-13", servings: "4" }).servings).toBe(4);
  });

  it.each(["2026-12-06", "2026-12-14"])("rejects %s, one day outside the plan, naming the plan's range", (date) => {
    const result = addMealSchema(WEEK).safeParse({ ...meal, date });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose a day from Mon 7 Dec to Sun 13 Dec.");
  });

  it("rejects zero servings, a missing recipe and an unknown meal type", () => {
    expect(addMealSchema(WEEK).safeParse({ ...meal, servings: "0" }).error?.issues[0]?.message).toBe(
      "Servings must be at least 1.",
    );
    expect(addMealSchema(WEEK).safeParse({ ...meal, recipeId: "" }).error?.issues[0]?.message).toBe(
      "Choose a recipe.",
    );
    expect(addMealSchema(WEEK).safeParse({ ...meal, mealType: "brunch" }).success).toBe(false);
  });

  it("only moves a meal to a day inside the plan", () => {
    expect(moveMealSchema(WEEK).safeParse({ date: "2026-12-10", mealType: "lunch" }).success).toBe(true);
    expect(moveMealSchema(WEEK).safeParse({ date: "2026-12-14", mealType: "lunch" }).success).toBe(false);
  });
});

describe("pickCurrentPlan and groupMealsByDay", () => {
  const plan = (id: string, start: string, end: string, status = "active") => ({
    id,
    title: null,
    start_date: start,
    end_date: end,
    status,
  });

  it("prefers the active plan covering today, then the next active plan", async () => {
    const { pickCurrentPlan } = await import("@/lib/planner/plans");
    const plans = [
      plan("next", "2026-12-14", "2026-12-20"),
      plan("now", "2026-12-07", "2026-12-13"),
      plan("draft", "2026-12-07", "2026-12-13", "draft"),
      plan("old", "2026-11-30", "2026-12-06"),
    ];
    expect(pickCurrentPlan(plans, "2026-12-13")?.id).toBe("now");
    expect(pickCurrentPlan(plans, "2026-12-14")?.id).toBe("next");
    expect(pickCurrentPlan(plans, "2026-12-21")).toBeNull();
  });

  it("lists every day and orders meals breakfast to snack", async () => {
    const { groupMealsByDay } = await import("@/lib/planner/plans");
    const grouped = groupMealsByDay(
      ["2026-12-07", "2026-12-08"],
      [
        { date: "2026-12-07", meal_type: "dinner" },
        { date: "2026-12-07", meal_type: "breakfast" },
      ],
    );
    expect(grouped).toEqual([
      {
        date: "2026-12-07",
        meals: [
          { date: "2026-12-07", meal_type: "breakfast" },
          { date: "2026-12-07", meal_type: "dinner" },
        ],
      },
      { date: "2026-12-08", meals: [] },
    ]);
  });
});
