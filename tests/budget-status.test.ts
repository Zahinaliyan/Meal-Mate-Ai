import { describe, expect, it } from "vitest";

import { calculateBudgetStatus, toCents } from "@/lib/budget/budget-status";

const status = (weeklyBudget: number | null | undefined, itemPrices: (number | null)[]) =>
  calculateBudgetStatus({ weeklyBudget, itemPrices }).status;

describe("calculateBudgetStatus", () => {
  it("is on track below 80% of the budget", () => {
    expect(status(100, [30, 49.99])).toBe("on_track");
    expect(status(100, [])).toBe("on_track");
  });

  it("is near budget from exactly 80% up to exactly 100%", () => {
    expect(status(100, [80])).toBe("near_budget");
    expect(status(100, [79.99])).toBe("on_track");
    expect(status(100, [90])).toBe("near_budget");
    expect(status(100, [100])).toBe("near_budget");
  });

  it("is over budget above 100%", () => {
    expect(status(100, [100.01])).toBe("over_budget");
    expect(status(75, [50, 50])).toBe("over_budget");
  });

  it("handles boundaries that would drift with floating point", () => {
    // 0.1 + 0.2 is 0.30000000000000004 in floating point; in cents it is exactly 30.
    expect(status(0.3, [0.1, 0.2])).toBe("near_budget");
    expect(status(75.5, [60.4])).toBe("near_budget"); // exactly 80%
    expect(status(75.5, [60.39])).toBe("on_track");
  });

  it("never divides by zero with a budget of 0", () => {
    const zeroSpend = calculateBudgetStatus({ weeklyBudget: 0, itemPrices: [0] });
    expect(zeroSpend).toMatchObject({ status: "on_track", usedRatio: null, remainingCents: 0 });
    const spend = calculateBudgetStatus({ weeklyBudget: 0, itemPrices: [5] });
    expect(spend).toMatchObject({ status: "over_budget", usedRatio: null, remainingCents: -500 });
    expect(status(0, [])).toBe("on_track");
  });

  it("reports no budget when the budget is unset", () => {
    expect(status(null, [10])).toBe("no_budget");
    expect(status(undefined, [10])).toBe("no_budget");
    expect(calculateBudgetStatus({ weeklyBudget: null, itemPrices: [10] })).toMatchObject({
      plannedCents: 1000,
      remainingCents: null,
      usedRatio: null,
    });
  });

  it("treats invalid budgets as unset", () => {
    expect(status(-5, [10])).toBe("no_budget");
    expect(status(Number.NaN, [10])).toBe("no_budget");
    expect(status(Number.POSITIVE_INFINITY, [10])).toBe("no_budget");
  });

  it("says price unavailable when items exist but none is priced (never $0)", () => {
    const summary = calculateBudgetStatus({ weeklyBudget: 50, itemPrices: [null, null] });
    expect(summary).toMatchObject({
      status: "price_unavailable",
      plannedCents: null,
      remainingCents: null,
      unpricedItemCount: 2,
    });
  });

  it("flags a partial estimate and uses only the priced items", () => {
    const summary = calculateBudgetStatus({ weeklyBudget: 100, itemPrices: [85, null] });
    expect(summary).toMatchObject({
      status: "near_budget",
      partial: true,
      plannedCents: 8500,
      pricedItemCount: 1,
      unpricedItemCount: 1,
    });
    expect(calculateBudgetStatus({ weeklyBudget: 100, itemPrices: [10] }).partial).toBe(false);
  });

  it("returns remaining budget and ratio", () => {
    expect(calculateBudgetStatus({ weeklyBudget: 75, itemPrices: [20.5, 10] })).toMatchObject({
      budgetCents: 7500,
      plannedCents: 3050,
      remainingCents: 4450,
      usedRatio: 3050 / 7500,
    });
    expect(calculateBudgetStatus({ weeklyBudget: 75, itemPrices: [80] }).remainingCents).toBe(-500);
  });

  it("ignores negative or non-finite prices as unpriced", () => {
    expect(calculateBudgetStatus({ weeklyBudget: 100, itemPrices: [-3, 10] })).toMatchObject({
      plannedCents: 1000,
      partial: true,
    });
  });
});

describe("toCents", () => {
  it("rounds to whole cents", () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(19.999)).toBe(2000);
    expect(toCents(0)).toBe(0);
    expect(toCents(null)).toBeNull();
    expect(toCents(-1)).toBeNull();
  });
});
