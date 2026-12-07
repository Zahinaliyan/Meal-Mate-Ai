import "server-only";

import type { BudgetSummary } from "@/lib/budget/budget-status";
import {
  pickCurrentPlan,
  sortMealsByType,
  summarizeBudget,
  summarizeShopping,
  type ShoppingSummary,
} from "@/lib/dashboard/summary";
import type { SupabaseServerClient } from "@/server/auth/session";
import {
  getPlannedMealsOn,
  getPlansCoveringDate,
  getShoppingItems,
  type PlannedMealRow,
  type PlanRow,
} from "@/server/data/dashboard";

export type DashboardData = {
  today: string;
  plan: PlanRow | null;
  todaysMeals: PlannedMealRow[];
  /** Null when there is no current plan (nothing to compare with the budget). */
  budget: BudgetSummary | null;
  /** The weekly budget to show when there is no plan yet. */
  profileBudget: number | null;
  currency: string | null;
  shopping: ShoppingSummary | null;
};

/** Everything the dashboard shows, for the signed-in user only. */
export async function getDashboardData(input: {
  supabase: SupabaseServerClient;
  userId: string;
  today: string;
  profile: { weekly_budget: number | null; currency: string | null };
}): Promise<DashboardData> {
  const { supabase, userId, today, profile } = input;
  const plan = pickCurrentPlan(await getPlansCoveringDate(supabase, userId, today));

  if (!plan) {
    return {
      today,
      plan: null,
      todaysMeals: [],
      budget: null,
      profileBudget: profile.weekly_budget,
      currency: profile.currency,
      shopping: null,
    };
  }

  const [meals, items] = await Promise.all([
    getPlannedMealsOn(supabase, plan.id, today),
    getShoppingItems(supabase, plan.id),
  ]);

  return {
    today,
    plan,
    todaysMeals: sortMealsByType(meals),
    budget: summarizeBudget({
      planBudget: plan.weekly_budget,
      profileBudget: profile.weekly_budget,
      items,
    }),
    profileBudget: profile.weekly_budget,
    currency: profile.currency,
    shopping: summarizeShopping(items),
  };
}
