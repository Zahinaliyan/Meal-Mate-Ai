import "server-only";

import { isDateInPlan, planEndDate } from "@/lib/planner/dates";
import type { SupabaseServerClient } from "@/server/auth/session";
import {
  deleteOwnPlan,
  deletePlannedMeal,
  findOverlappingActivePlan,
  getOwnPlan,
  insertPlan,
  insertPlannedMeal,
  updatePlannedMeal,
  type PlanSummary,
} from "@/server/data/meal-plans";
import { getOwnRecipeOption } from "@/server/data/recipes";

/*
 * Planner rules on the server. The database enforces the same rules (RLS,
 * planned meal dates inside the plan, no overlapping active plans); these
 * checks run first so the user gets a clear message instead of an error code.
 */

export type CreatePlanResult =
  | { ok: true; id: string }
  | { ok: false; reason: "overlap"; existingPlanId: string | null }
  | { ok: false; reason: "invalid" | "failed" };

export async function createPlan(
  supabase: SupabaseServerClient,
  userId: string,
  input: { title: string | null; startDate: string; days: number; weeklyBudget: number | null; householdSize: number },
): Promise<CreatePlanResult> {
  const range = { start_date: input.startDate, end_date: planEndDate(input.startDate, input.days) };
  const outcome = await insertPlan(supabase, {
    title: input.title,
    ...range,
    household_size: input.householdSize,
    weekly_budget: input.weeklyBudget,
  });
  if (outcome.ok) return outcome;
  if (outcome.code === "23P01") {
    // One active plan per week: point the user at the plan that is in the way.
    const existing = await findOverlappingActivePlan(supabase, userId, range);
    return { ok: false, reason: "overlap", existingPlanId: existing?.id ?? null };
  }
  if (outcome.code === "23514") return { ok: false, reason: "invalid" };
  return { ok: false, reason: "failed" };
}

export type PlanWriteResult =
  | { ok: true }
  | { ok: false; reason: "meal_not_found" | "recipe_not_allowed" | "date_outside" | "failed" };

/** The user's own plan, or null for a missing plan and for another user's plan alike. */
export async function loadOwnPlan(
  supabase: SupabaseServerClient,
  userId: string,
  planId: string,
): Promise<PlanSummary | null> {
  return getOwnPlan(supabase, userId, planId);
}

function writeFailure(code: string | null): PlanWriteResult {
  // 23514: the database's own date check (e.g. the plan changed meanwhile).
  return { ok: false, reason: code === "23514" ? "date_outside" : "failed" };
}

/**
 * The plan passed to addMeal, moveMeal and removeMeal must come from
 * loadOwnPlan. Adds one of the user's own recipes to their plan (decision Q2: never
 * another user's recipe, not even a public one). Servings default to the recipe's.
 */
export async function addMeal(
  supabase: SupabaseServerClient,
  userId: string,
  plan: PlanSummary,
  input: { recipeId: string; date: string; mealType: string; servings: number | null },
): Promise<PlanWriteResult> {
  if (!isDateInPlan(input.date, plan)) return { ok: false, reason: "date_outside" };
  const recipe = await getOwnRecipeOption(supabase, userId, input.recipeId);
  if (!recipe) return { ok: false, reason: "recipe_not_allowed" };

  const outcome = await insertPlannedMeal(supabase, {
    meal_plan_id: plan.id,
    recipe_id: recipe.id,
    date: input.date,
    meal_type: input.mealType,
    servings: input.servings ?? recipe.servings,
  });
  return outcome.ok ? { ok: true } : writeFailure(outcome.code);
}

export async function moveMeal(
  supabase: SupabaseServerClient,
  plan: PlanSummary,
  mealId: string,
  input: { date: string; mealType: string },
): Promise<PlanWriteResult> {
  if (!isDateInPlan(input.date, plan)) return { ok: false, reason: "date_outside" };
  const outcome = await updatePlannedMeal(supabase, plan.id, mealId, { date: input.date, meal_type: input.mealType });
  if (!outcome.ok) return writeFailure(outcome.code);
  return outcome.count === 1 ? { ok: true } : { ok: false, reason: "meal_not_found" };
}

export async function removeMeal(
  supabase: SupabaseServerClient,
  plan: PlanSummary,
  mealId: string,
): Promise<PlanWriteResult> {
  const outcome = await deletePlannedMeal(supabase, plan.id, mealId);
  if (!outcome.ok) return writeFailure(outcome.code);
  return outcome.count === 1 ? { ok: true } : { ok: false, reason: "meal_not_found" };
}

export async function deletePlan(
  supabase: SupabaseServerClient,
  userId: string,
  planId: string,
): Promise<{ ok: true } | { ok: false; reason: "plan_not_found" | "failed" }> {
  const deleted = await deleteOwnPlan(supabase, userId, planId);
  if (deleted === null) return { ok: false, reason: "failed" };
  if (deleted === 0) return { ok: false, reason: "plan_not_found" };
  return { ok: true };
}
