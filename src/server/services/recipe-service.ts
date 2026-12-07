import "server-only";

import { toSaveRecipePayload, type RecipeFormValues } from "@/lib/validation/recipe";
import type { SupabaseServerClient } from "@/server/auth/session";
import { deleteOwnRecipe, saveRecipeRows } from "@/server/data/recipes";

export type SaveRecipeResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_found" | "invalid" | "failed" };

/**
 * Saves a recipe and its ingredients atomically (save_recipe in the database).
 * A recipe that does not exist and one owned by someone else give the same
 * "not_found" answer, so the response never reveals another user's recipe.
 */
export async function saveRecipe(
  supabase: SupabaseServerClient,
  recipeId: string | null,
  values: RecipeFormValues,
): Promise<SaveRecipeResult> {
  const outcome = await saveRecipeRows(supabase, recipeId, toSaveRecipePayload(values));
  if (outcome.ok) return outcome;
  if (outcome.code === "P0002") return { ok: false, reason: "not_found" };
  // Check constraint, bad value: the shared schema should have caught it first.
  if (outcome.code === "23514" || outcome.code === "22P02" || outcome.code === "22023") {
    return { ok: false, reason: "invalid" };
  }
  return { ok: false, reason: "failed" };
}

export type DeleteRecipeResult = { ok: true } | { ok: false; reason: "not_found" | "failed" };

/** Deletes one of the user's own recipes. Planned meals keep its title (the database sets recipe_id to null). */
export async function deleteRecipe(
  supabase: SupabaseServerClient,
  userId: string,
  recipeId: string,
): Promise<DeleteRecipeResult> {
  const deleted = await deleteOwnRecipe(supabase, userId, recipeId);
  if (deleted === null) return { ok: false, reason: "failed" };
  if (deleted === 0) return { ok: false, reason: "not_found" };
  return { ok: true };
}
