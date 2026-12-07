"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { pickFormFields, type ActionResult, type FormState } from "@/lib/validation/form";
import {
  ADD_MEAL_FIELDS,
  addMealSchema,
  CREATE_PLAN_FIELDS,
  createPlanSchema,
  idSchema,
  MOVE_MEAL_FIELDS,
  moveMealSchema,
} from "@/lib/validation/meal-plan";
import {
  MEAL_NOT_FOUND_MESSAGE,
  MEAL_RECIPE_NOT_ALLOWED_MESSAGE,
  PLAN_NOT_FOUND_MESSAGE,
  PLAN_OVERLAP_MESSAGE,
  PLAN_SAVE_FAILED_MESSAGE,
} from "@/server/actions/messages";
import { requireActionUser } from "@/server/auth/action-user";
import { getProfile } from "@/server/data/profiles";
import {
  addMeal,
  createPlan,
  deletePlan,
  loadOwnPlan,
  moveMeal,
  removeMeal,
  type PlanWriteResult,
} from "@/server/services/planner-service";

/*
 * Planner server actions. Each one verifies the user with getUser(), checks
 * every id it receives, loads the plan as the user (RLS) before touching its
 * meals, and validates input with the shared Zod schemas. The plan's dates
 * come from the database, never from the form.
 */

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[]>;
}

const NOT_FOUND: ActionResult = { ok: false, formError: PLAN_NOT_FOUND_MESSAGE };

export async function createPlanAction(_prev: FormState, formData: FormData): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;

  const parsed = createPlanSchema.safeParse(pickFormFields(formData, CREATE_PLAN_FIELDS));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const profile = await getProfile(auth.supabase, auth.user.id);
  const result = await createPlan(auth.supabase, auth.user.id, {
    ...parsed.data,
    householdSize: profile?.household_size ?? 1,
  });
  if (!result.ok) {
    if (result.reason === "overlap") {
      return {
        ok: false,
        formError: PLAN_OVERLAP_MESSAGE,
        formErrorLink: result.existingPlanId
          ? { href: `/planner/${result.existingPlanId}`, label: "Open the existing plan" }
          : undefined,
        fieldErrors: { startDate: ["These days overlap another active plan."] },
      };
    }
    return { ok: false, formError: PLAN_SAVE_FAILED_MESSAGE };
  }

  revalidatePath("/planner");
  redirect(`/planner/${result.id}?created=1`);
}

function writeResult(result: PlanWriteResult, planId: string, message: string, dateField = "date"): ActionResult {
  if (result.ok) {
    revalidatePath(`/planner/${planId}`);
    return { ok: true, message };
  }
  switch (result.reason) {
    case "meal_not_found":
      return { ok: false, formError: MEAL_NOT_FOUND_MESSAGE };
    case "recipe_not_allowed":
      return { ok: false, formError: MEAL_RECIPE_NOT_ALLOWED_MESSAGE, fieldErrors: { recipeId: [MEAL_RECIPE_NOT_ALLOWED_MESSAGE] } };
    case "date_outside":
      return { ok: false, fieldErrors: { [dateField]: ["Choose a day inside this plan."] } };
    default:
      return { ok: false, formError: PLAN_SAVE_FAILED_MESSAGE };
  }
}

export async function addMealAction(planId: unknown, _prev: FormState, formData: FormData): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;
  const id = idSchema.safeParse(planId);
  if (!id.success) return NOT_FOUND;
  const plan = await loadOwnPlan(auth.supabase, auth.user.id, id.data);
  if (!plan) return NOT_FOUND;

  const parsed = addMealSchema(plan).safeParse(pickFormFields(formData, ADD_MEAL_FIELDS));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const result = await addMeal(auth.supabase, auth.user.id, plan, parsed.data);
  return writeResult(result, plan.id, "Meal added.");
}

export async function moveMealAction(
  planId: unknown,
  mealId: unknown,
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;
  const ids = z.tuple([idSchema, idSchema]).safeParse([planId, mealId]);
  if (!ids.success) return NOT_FOUND;
  const plan = await loadOwnPlan(auth.supabase, auth.user.id, ids.data[0]);
  if (!plan) return NOT_FOUND;

  const parsed = moveMealSchema(plan).safeParse(pickFormFields(formData, MOVE_MEAL_FIELDS));
  if (!parsed.success) return { ok: false, fieldErrors: fieldErrors(parsed.error) };

  const result = await moveMeal(auth.supabase, plan, ids.data[1], parsed.data);
  return writeResult(result, plan.id, "Meal moved.");
}

export async function removeMealAction(planId: unknown, mealId: unknown): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;
  const ids = z.tuple([idSchema, idSchema]).safeParse([planId, mealId]);
  if (!ids.success) return NOT_FOUND;
  const plan = await loadOwnPlan(auth.supabase, auth.user.id, ids.data[0]);
  if (!plan) return NOT_FOUND;

  const result = await removeMeal(auth.supabase, plan, ids.data[1]);
  return writeResult(result, plan.id, "Meal removed.");
}

export async function deletePlanAction(planId: unknown): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;
  const id = idSchema.safeParse(planId);
  if (!id.success) return NOT_FOUND;

  const result = await deletePlan(auth.supabase, auth.user.id, id.data);
  if (!result.ok) {
    return result.reason === "plan_not_found" ? NOT_FOUND : { ok: false, formError: PLAN_SAVE_FAILED_MESSAGE };
  }
  revalidatePath("/planner");
  redirect("/planner?deleted=1");
}
