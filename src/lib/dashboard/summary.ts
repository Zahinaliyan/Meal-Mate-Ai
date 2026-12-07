import { calculateBudgetStatus, type BudgetSummary } from "@/lib/budget/budget-status";

/*
 * Pure dashboard logic (no I/O), so it can be unit-tested:
 * which plan is "current", meal order, and the shopping / budget summaries.
 */

export const MEAL_TYPE_ORDER = ["breakfast", "lunch", "dinner", "snack"] as const;

type PlanLike = { status: string; start_date: string };

/** Prefers an active plan, then a draft, then any; ties go to the latest start date. */
export function pickCurrentPlan<T extends PlanLike>(plans: readonly T[]): T | null {
  const rank = (status: string) => (status === "active" ? 0 : status === "draft" ? 1 : 2);
  return (
    [...plans].sort(
      (a, b) => rank(a.status) - rank(b.status) || b.start_date.localeCompare(a.start_date),
    )[0] ?? null
  );
}

export function sortMealsByType<T extends { meal_type: string }>(meals: readonly T[]): T[] {
  const order = (type: string) => {
    const index = MEAL_TYPE_ORDER.indexOf(type as (typeof MEAL_TYPE_ORDER)[number]);
    return index === -1 ? MEAL_TYPE_ORDER.length : index;
  };
  return [...meals].sort((a, b) => order(a.meal_type) - order(b.meal_type));
}

export type ShoppingSummary = { total: number; toBuy: number; purchased: number; pantry: number };

type ItemLike = { is_purchased: boolean; is_pantry_item: boolean; estimated_price: number | null };

export function summarizeShopping(items: readonly ItemLike[]): ShoppingSummary {
  const pantry = items.filter((item) => item.is_pantry_item).length;
  const active = items.filter((item) => !item.is_pantry_item);
  const purchased = active.filter((item) => item.is_purchased).length;
  return { total: items.length, pantry, purchased, toBuy: active.length - purchased };
}

/**
 * Budget for the week: the plan's own budget if it has one, else the profile's.
 * Pantry items are left out of the planned total (PRD §6.4 budget rules).
 */
export function summarizeBudget(input: {
  planBudget: number | null | undefined;
  profileBudget: number | null | undefined;
  items: readonly ItemLike[];
}): BudgetSummary {
  const weeklyBudget = input.planBudget ?? input.profileBudget ?? null;
  return calculateBudgetStatus({
    weeklyBudget,
    itemPrices: input.items.filter((item) => !item.is_pantry_item).map((item) => item.estimated_price),
  });
}
