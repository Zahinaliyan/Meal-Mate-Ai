/**
 * Weekly budget status (Architecture §10.2, corrected on Thursday).
 *
 * Pure function: no I/O, no dates, no currency formatting. All comparisons use
 * whole cents so the 80% and 100% boundaries are exact (no float drift).
 *
 *   no_budget          weekly budget not set
 *   price_unavailable  the list has items but none has a price
 *   on_track           planned total under 80% of the budget
 *   near_budget        80% to 100% of the budget, both ends included
 *   over_budget        above the budget
 * A budget of 0 never divides: total 0 is on_track, anything above is over_budget.
 * A status is a warning only; it must never block saving or cooking a plan.
 */
export type BudgetStatus =
  | "no_budget"
  | "price_unavailable"
  | "on_track"
  | "near_budget"
  | "over_budget";

export type BudgetSummary = {
  status: BudgetStatus;
  budgetCents: number | null;
  /** Sum of priced items; null when nothing has a price. */
  plannedCents: number | null;
  /** budget − planned; negative when over. Null without a budget or prices. */
  remainingCents: number | null;
  /** Share of the budget used (0.5 = 50%); null when the budget is unset or 0. */
  usedRatio: number | null;
  /** True when some, but not all, items have a price. */
  partial: boolean;
  pricedItemCount: number;
  unpricedItemCount: number;
};

export const NEAR_BUDGET_PERCENT = 80;

/** Converts a money amount to whole cents. Non-finite or negative values are "no value". */
export function toCents(amount: number | null | undefined): number | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount) || amount < 0) {
    return null;
  }
  return Math.round(amount * 100);
}

export function calculateBudgetStatus(input: {
  weeklyBudget: number | null | undefined;
  /** Estimated price of each item still to buy (pantry items already left out). */
  itemPrices: readonly (number | null | undefined)[];
}): BudgetSummary {
  const budgetCents = toCents(input.weeklyBudget);
  const prices = input.itemPrices.map(toCents);
  const priced = prices.filter((cents): cents is number => cents !== null);
  const pricedItemCount = priced.length;
  const unpricedItemCount = prices.length - pricedItemCount;
  const hasItems = prices.length > 0;

  const plannedCents = hasItems && pricedItemCount === 0 ? null : priced.reduce((sum, c) => sum + c, 0);
  const partial = pricedItemCount > 0 && unpricedItemCount > 0;
  const base = { budgetCents, plannedCents, partial, pricedItemCount, unpricedItemCount };

  if (budgetCents === null) {
    return { ...base, status: "no_budget", remainingCents: null, usedRatio: null };
  }
  if (plannedCents === null) {
    return { ...base, status: "price_unavailable", remainingCents: null, usedRatio: null };
  }

  const remainingCents = budgetCents - plannedCents;
  if (budgetCents === 0) {
    return {
      ...base,
      status: plannedCents === 0 ? "on_track" : "over_budget",
      remainingCents,
      usedRatio: null,
    };
  }

  const usedRatio = plannedCents / budgetCents;
  // Integer comparison: planned < 80% of budget  ⇔  planned × 100 < budget × 80.
  let status: BudgetStatus;
  if (plannedCents * 100 < budgetCents * NEAR_BUDGET_PERCENT) status = "on_track";
  else if (plannedCents <= budgetCents) status = "near_budget";
  else status = "over_budget";

  return { ...base, status, remainingCents, usedRatio };
}
