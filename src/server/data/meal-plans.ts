import "server-only";

import type { SupabaseServerClient } from "@/server/auth/session";

/*
 * Meal plan queries. Every query runs as the signed-in user under RLS and
 * also filters by owner_id from getUser(); planned meals are always reached
 * through a plan id that was first checked to belong to the user.
 */

export type PlanSummary = {
  id: string;
  title: string | null;
  start_date: string;
  end_date: string;
  status: string;
  weekly_budget: number | null;
};

export type PlannedMealRow = {
  id: string;
  recipe_id: string | null;
  title: string | null;
  date: string;
  meal_type: string;
  servings: number;
  recipe: { title: string } | null;
};

const PLAN_COLUMNS = "id, title, start_date, end_date, status, weekly_budget";

export async function listOwnPlans(supabase: SupabaseServerClient, userId: string): Promise<PlanSummary[]> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select(PLAN_COLUMNS)
    .eq("owner_id", userId)
    .order("start_date", { ascending: false })
    .limit(100);
  if (error) throw new Error("Could not load plans.");
  return data;
}

export async function getOwnPlan(
  supabase: SupabaseServerClient,
  userId: string,
  planId: string,
): Promise<PlanSummary | null> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select(PLAN_COLUMNS)
    .eq("id", planId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load the plan.");
  return data;
}

/** The user's active plan that shares a day with the given range, if any. */
export async function findOverlappingActivePlan(
  supabase: SupabaseServerClient,
  userId: string,
  range: { start_date: string; end_date: string },
): Promise<PlanSummary | null> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select(PLAN_COLUMNS)
    .eq("owner_id", userId)
    .eq("status", "active")
    .lte("start_date", range.end_date)
    .gte("end_date", range.start_date)
    .order("start_date")
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function listPlannedMeals(supabase: SupabaseServerClient, planId: string): Promise<PlannedMealRow[]> {
  const { data, error } = await supabase
    .from("planned_meals")
    .select("id, recipe_id, title, date, meal_type, servings, recipe:recipes (title)")
    .eq("meal_plan_id", planId)
    .order("date")
    .order("created_at")
    .order("id");
  if (error) throw new Error("Could not load the plan's meals.");
  return data;
}

export type InsertPlanOutcome = { ok: true; id: string } | { ok: false; code: string | null };

export async function insertPlan(
  supabase: SupabaseServerClient,
  row: {
    title: string | null;
    start_date: string;
    end_date: string;
    household_size: number;
    weekly_budget: number | null;
  },
): Promise<InsertPlanOutcome> {
  // owner_id defaults to auth.uid() in the database; RLS checks it again.
  const { data, error } = await supabase
    .from("meal_plans")
    .insert({ ...row, status: "active" })
    .select("id")
    .single();
  if (error) return { ok: false, code: error.code ?? null };
  return { ok: true, id: data.id };
}

/** Returns how many rows were deleted (0 or 1), or null on error. */
export async function deleteOwnPlan(supabase: SupabaseServerClient, userId: string, planId: string) {
  const { data, error } = await supabase
    .from("meal_plans")
    .delete()
    .eq("id", planId)
    .eq("owner_id", userId)
    .select("id");
  if (error) return null;
  return data.length;
}

export type MealWriteOutcome = { ok: true; count: number } | { ok: false; code: string | null };

export async function insertPlannedMeal(
  supabase: SupabaseServerClient,
  row: { meal_plan_id: string; recipe_id: string; date: string; meal_type: string; servings: number },
): Promise<MealWriteOutcome> {
  const { error } = await supabase.from("planned_meals").insert(row);
  if (error) return { ok: false, code: error.code ?? null };
  return { ok: true, count: 1 };
}

export async function updatePlannedMeal(
  supabase: SupabaseServerClient,
  planId: string,
  mealId: string,
  changes: { date: string; meal_type: string },
): Promise<MealWriteOutcome> {
  const { data, error } = await supabase
    .from("planned_meals")
    .update(changes)
    .eq("id", mealId)
    .eq("meal_plan_id", planId)
    .select("id");
  if (error) return { ok: false, code: error.code ?? null };
  return { ok: true, count: data.length };
}

export async function deletePlannedMeal(
  supabase: SupabaseServerClient,
  planId: string,
  mealId: string,
): Promise<MealWriteOutcome> {
  const { data, error } = await supabase
    .from("planned_meals")
    .delete()
    .eq("id", mealId)
    .eq("meal_plan_id", planId)
    .select("id");
  if (error) return { ok: false, code: error.code ?? null };
  return { ok: true, count: data.length };
}
