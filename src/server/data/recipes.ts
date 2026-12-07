import "server-only";

import { escapeLikePattern, type RecipeListQuery } from "@/lib/validation/recipe";
import type { SupabaseServerClient } from "@/server/auth/session";
import type { Json } from "@/types/database";

/*
 * Recipe queries. Every query runs as the signed-in user under RLS, and also
 * filters by owner_id from getUser() (never from the client), so these pages
 * only ever show the user's own recipes (decision Q4).
 */

export const RECIPE_PAGE_SIZE = 20;

export type RecipeListItem = {
  id: string;
  title: string;
  servings: number;
  prep_minutes: number | null;
  cook_minutes: number | null;
  meal_type: string | null;
  visibility: string;
  updated_at: string;
};

export type RecipeIngredientRow = { id: string; name: string; quantity: number | null; unit: string | null };

export type RecipeDetail = RecipeListItem & {
  description: string | null;
  instructions: string[];
  source_type: string;
  ingredients: RecipeIngredientRow[];
};

export type RecipeOption = { id: string; title: string; servings: number; meal_type: string | null };

const LIST_COLUMNS = "id, title, servings, prep_minutes, cook_minutes, meal_type, visibility, updated_at";

export async function listOwnRecipes(
  supabase: SupabaseServerClient,
  userId: string,
  query: RecipeListQuery,
): Promise<{ items: RecipeListItem[]; total: number }> {
  const from = (query.page - 1) * RECIPE_PAGE_SIZE;
  let request = supabase
    .from("recipes")
    .select(LIST_COLUMNS, { count: "exact" })
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false })
    .order("id")
    .range(from, from + RECIPE_PAGE_SIZE - 1);
  if (query.q) request = request.ilike("title", `%${escapeLikePattern(query.q)}%`);
  if (query.mealType) request = request.eq("meal_type", query.mealType);
  if (query.visibility) request = request.eq("visibility", query.visibility);

  const { data, error, count } = await request;
  if (error) throw new Error("Could not load recipes.");
  return { items: data, total: count ?? data.length };
}

function toInstructions(value: Json): string[] {
  return Array.isArray(value) ? value.filter((step): step is string => typeof step === "string") : [];
}

/** One of the user's own recipes with its ingredients in saved order, or null. */
export async function getOwnRecipe(
  supabase: SupabaseServerClient,
  userId: string,
  recipeId: string,
): Promise<RecipeDetail | null> {
  const { data, error } = await supabase
    .from("recipes")
    .select(
      `${LIST_COLUMNS}, description, instructions, source_type,
       recipe_ingredients (id, name, quantity, unit, created_at)`,
    )
    .eq("id", recipeId)
    .eq("owner_id", userId)
    .order("created_at", { referencedTable: "recipe_ingredients" })
    .order("id", { referencedTable: "recipe_ingredients" })
    .maybeSingle();
  if (error) throw new Error("Could not load the recipe.");
  if (!data) return null;
  const { recipe_ingredients, instructions, ...recipe } = data;
  return {
    ...recipe,
    instructions: toInstructions(instructions),
    ingredients: recipe_ingredients.map(({ id, name, quantity, unit }) => ({ id, name, quantity, unit })),
  };
}

export type SaveRecipeOutcome = { ok: true; id: string } | { ok: false; code: string | null };

/** Calls save_recipe(): the recipe and all its ingredients in one transaction. */
export async function saveRecipeRows(
  supabase: SupabaseServerClient,
  recipeId: string | null,
  payload: { recipe: Json; ingredients: Json },
): Promise<SaveRecipeOutcome> {
  const { data, error } = await supabase.rpc("save_recipe", {
    // The generated type marks this as string, but null means "create".
    p_recipe_id: recipeId as string,
    p_recipe: payload.recipe,
    p_ingredients: payload.ingredients,
  });
  if (error || typeof data !== "string") return { ok: false, code: error?.code ?? null };
  return { ok: true, id: data };
}

/** Deletes one of the user's own recipes. Returns how many rows were deleted (0 or 1). */
export async function deleteOwnRecipe(supabase: SupabaseServerClient, userId: string, recipeId: string) {
  const { data, error } = await supabase
    .from("recipes")
    .delete()
    .eq("id", recipeId)
    .eq("owner_id", userId)
    .select("id");
  if (error) return null;
  return data.length;
}

/** The user's own recipes for the planner's recipe picker (Q2: own recipes only). */
export async function listRecipeOptions(supabase: SupabaseServerClient, userId: string): Promise<RecipeOption[]> {
  const { data, error } = await supabase
    .from("recipes")
    .select("id, title, servings, meal_type")
    .eq("owner_id", userId)
    .order("title")
    .limit(500);
  if (error) throw new Error("Could not load recipes.");
  return data;
}

/** One of the user's own recipes, for checks before planning it. */
export async function getOwnRecipeOption(
  supabase: SupabaseServerClient,
  userId: string,
  recipeId: string,
): Promise<RecipeOption | null> {
  const { data, error } = await supabase
    .from("recipes")
    .select("id, title, servings, meal_type")
    .eq("id", recipeId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load the recipe.");
  return data;
}
