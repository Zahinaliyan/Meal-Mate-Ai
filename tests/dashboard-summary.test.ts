import { describe, expect, it } from "vitest";

import { pickCurrentPlan, sortMealsByType, summarizeBudget, summarizeShopping } from "@/lib/dashboard/summary";

const item = (estimated_price: number | null, extra: Partial<{ is_purchased: boolean; is_pantry_item: boolean }> = {}) => ({
  estimated_price,
  is_purchased: false,
  is_pantry_item: false,
  ...extra,
});

describe("pickCurrentPlan", () => {
  it("returns null when there are no plans", () => {
    expect(pickCurrentPlan([])).toBeNull();
  });

  it("prefers active, then draft, then the latest start date", () => {
    const plans = [
      { id: "old-draft", status: "draft", start_date: "2026-12-01" },
      { id: "done", status: "completed", start_date: "2026-12-07" },
      { id: "new-draft", status: "draft", start_date: "2026-12-05" },
    ];
    expect(pickCurrentPlan(plans)?.id).toBe("new-draft");
    expect(pickCurrentPlan([...plans, { id: "active", status: "active", start_date: "2026-11-30" }])?.id).toBe("active");
  });
});

describe("sortMealsByType", () => {
  it("orders breakfast, lunch, dinner, snack and puts unknown types last", () => {
    const meals = ["snack", "dinner", "other", "breakfast", "lunch"].map((meal_type) => ({ meal_type }));
    expect(sortMealsByType(meals).map((meal) => meal.meal_type)).toEqual([
      "breakfast",
      "lunch",
      "dinner",
      "snack",
      "other",
    ]);
  });
});

describe("summarizeShopping", () => {
  it("counts to-buy, bought and pantry items separately", () => {
    const summary = summarizeShopping([
      item(1),
      item(2, { is_purchased: true }),
      item(null, { is_pantry_item: true }),
      item(null, { is_pantry_item: true, is_purchased: true }),
    ]);
    expect(summary).toEqual({ total: 4, toBuy: 1, purchased: 1, pantry: 2 });
  });

  it("handles an empty list", () => {
    expect(summarizeShopping([])).toEqual({ total: 0, toBuy: 0, purchased: 0, pantry: 0 });
  });
});

describe("summarizeBudget", () => {
  it("uses the plan's budget before the profile's", () => {
    const summary = summarizeBudget({ planBudget: 50, profileBudget: 500, items: [item(45)] });
    expect(summary.budgetCents).toBe(5000);
    expect(summary.status).toBe("near_budget");
  });

  it("falls back to the profile budget", () => {
    expect(summarizeBudget({ planBudget: null, profileBudget: 100, items: [item(10)] }).status).toBe("on_track");
  });

  it("reports no_budget when neither is set", () => {
    expect(summarizeBudget({ planBudget: null, profileBudget: undefined, items: [item(10)] }).status).toBe("no_budget");
  });

  it("leaves pantry items out of the planned total", () => {
    const summary = summarizeBudget({
      planBudget: 100,
      profileBudget: null,
      items: [item(30), item(500, { is_pantry_item: true })],
    });
    expect(summary.plannedCents).toBe(3000);
    expect(summary.status).toBe("on_track");
  });
});
