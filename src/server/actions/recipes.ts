"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionResult, FormState } from "@/lib/validation/form";
import { idSchema } from "@/lib/validation/meal-plan";
import { readRecipeForm, recipeFieldErrors, recipeFormSchema } from "@/lib/validation/recipe";
import {
  RECIPE_DELETE_FAILED_MESSAGE,
  RECIPE_NOT_FOUND_MESSAGE,
  RECIPE_SAVE_FAILED_MESSAGE,
} from "@/server/actions/messages";
import { requireActionUser } from "@/server/auth/action-user";
import { deleteRecipe, saveRecipe } from "@/server/services/recipe-service";

/*
 * Recipe server actions. Each one:
 *   1. verifies the signed-in user with getUser() (never trusts a user id from the form);
 *   2. validates input with the shared Zod schema;
 *   3. writes through save_recipe / RLS, which only allow the user's own recipes;
 *   4. returns an ActionResult instead of throwing (or redirects on success).
 * Recipe content is never logged.
 */

async function save(recipeId: string | null, formData: FormData): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;

  const parsed = recipeFormSchema.safeParse(readRecipeForm(formData));
  if (!parsed.success) {
    return { ok: false, fieldErrors: recipeFieldErrors(parsed.error) };
  }

  const result = await saveRecipe(auth.supabase, recipeId, parsed.data);
  if (!result.ok) {
    return {
      ok: false,
      formError: result.reason === "not_found" ? RECIPE_NOT_FOUND_MESSAGE : RECIPE_SAVE_FAILED_MESSAGE,
    };
  }

  revalidatePath("/recipes");
  redirect(`/recipes/${result.id}?saved=1`);
}

export async function createRecipeAction(_prev: FormState, formData: FormData): Promise<ActionResult> {
  return save(null, formData);
}

export async function updateRecipeAction(
  recipeId: unknown,
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const id = idSchema.safeParse(recipeId);
  if (!id.success) return { ok: false, formError: RECIPE_NOT_FOUND_MESSAGE };
  return save(id.data, formData);
}

export async function deleteRecipeAction(recipeId: unknown): Promise<ActionResult> {
  const auth = await requireActionUser();
  if (!auth.ok) return auth.result;

  const id = idSchema.safeParse(recipeId);
  if (!id.success) return { ok: false, formError: RECIPE_NOT_FOUND_MESSAGE };

  const result = await deleteRecipe(auth.supabase, auth.user.id, id.data);
  if (!result.ok) {
    return {
      ok: false,
      formError: result.reason === "not_found" ? RECIPE_NOT_FOUND_MESSAGE : RECIPE_DELETE_FAILED_MESSAGE,
    };
  }

  revalidatePath("/recipes");
  redirect("/recipes?deleted=1");
}
