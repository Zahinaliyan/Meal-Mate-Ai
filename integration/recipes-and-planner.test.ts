import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { RecipeFormValues } from "@/lib/validation/recipe";
import type { SupabaseServerClient } from "@/server/auth/session";

import { adminClient, createSignedInUser, readLocalSupabaseEnv } from "./local-supabase";

vi.mock("server-only", () => ({}));

/*
 * The recipe and planner services against the real local database, as two
 * signed-in users. Proves RLS, save_recipe and the planner rules together.
 */

const env = readLocalSupabaseEnv();
const admin = adminClient(env);
const created: string[] = [];

const { saveRecipe, deleteRecipe } = await import("@/server/services/recipe-service");
const { getOwnRecipe, listOwnRecipes } = await import("@/server/data/recipes");
const { createPlan, addMeal, loadOwnPlan, moveMeal, removeMeal, deletePlan } = await import(
  "@/server/services/planner-service"
);
const { listPlannedMeals } = await import("@/server/data/meal-plans");

type User = Awaited<ReturnType<typeof createSignedInUser>> & { db: SupabaseServerClient };

async function user(prefix: string): Promise<User> {
  const u = await createSignedInUser(env, admin, prefix);
  created.push(u.id);
  return { ...u, db: u.client as unknown as SupabaseServerClient };
}

const SOUP: RecipeFormValues = {
  title: "Integration soup",
  description: null,
  servings: 2,
  prepMinutes: 5,
  cookMinutes: null,
  instructions: ["Chop.", "Simmer."],
  mealType: "dinner",
  visibility: "private",
  ingredients: [
    { name: "Carrot", quantity: 2, unit: null },
    { name: "Stock", quantity: 1, unit: "l" },
  ],
};

let a: User;
let b: User;

beforeAll(async () => {
  a = await user("int-recipes-a");
  b = await user("int-recipes-b");
});

afterAll(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("recipes (real local database)", () => {
  it("saves a recipe and its ingredients in order, for the signed-in user", async () => {
    const saved = await saveRecipe(a.db, null, SOUP);
    expect(saved.ok).toBe(true);
    const recipe = await getOwnRecipe(a.db, a.id, (saved as { id: string }).id);
    expect(recipe?.instructions).toEqual(["Chop.", "Simmer."]);
    expect(recipe?.ingredients.map((i) => i.name)).toEqual(["Carrot", "Stock"]);
  });

  it("user B cannot read, edit or delete A's recipe", async () => {
    const saved = (await saveRecipe(a.db, null, { ...SOUP, title: "A's secret soup" })) as { id: string };

    expect(await getOwnRecipe(b.db, b.id, saved.id)).toBeNull();
    const direct = await b.client.from("recipes").select("id").eq("id", saved.id);
    expect(direct.data).toEqual([]);
    expect((await listOwnRecipes(b.db, b.id, { q: "", page: 1 })).items).toEqual([]);

    expect(await saveRecipe(b.db, saved.id, { ...SOUP, title: "Hijacked" })).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(await deleteRecipe(b.db, b.id, saved.id)).toEqual({ ok: false, reason: "not_found" });
    // Even with A's id as the owner filter, B's delete removes nothing (RLS).
    expect(await deleteRecipe(b.db, a.id, saved.id)).toEqual({ ok: false, reason: "not_found" });
    const ingredient = await b.client.from("recipe_ingredients").insert({ recipe_id: saved.id, name: "Salt" });
    expect(ingredient.error?.code).toBe("42501");

    const still = await getOwnRecipe(a.db, a.id, saved.id);
    expect(still?.title).toBe("A's secret soup");
    expect(still?.ingredients).toHaveLength(2);
  });

  it("a failed save changes nothing (atomic)", async () => {
    const saved = (await saveRecipe(a.db, null, SOUP)) as { id: string };
    // Second ingredient is invalid for the database: the whole update rolls back.
    const { error } = await a.client.rpc("save_recipe", {
      p_recipe_id: saved.id,
      p_recipe: { title: "Changed", servings: 4, instructions: ["x"], visibility: "private" },
      p_ingredients: [{ name: "Fine" }, { name: "   " }],
    });
    expect(error?.code).toBe("23514");
    const recipe = await getOwnRecipe(a.db, a.id, saved.id);
    expect(recipe?.title).toBe("Integration soup");
    expect(recipe?.ingredients.map((i) => i.name)).toEqual(["Carrot", "Stock"]);
  });
});

describe("planner (real local database)", () => {
  let planId: string;
  let recipeA: string;

  beforeAll(async () => {
    recipeA = ((await saveRecipe(a.db, null, SOUP)) as { id: string }).id;
    const plan = await createPlan(a.db, a.id, {
      title: null,
      startDate: "2027-01-04",
      days: 7,
      weeklyBudget: 60,
      householdSize: 2,
    });
    expect(plan.ok).toBe(true);
    planId = (plan as { id: string }).id;
  });

  it("A plans, moves and removes a meal from their own recipe", async () => {
    const plan = (await loadOwnPlan(a.db, a.id, planId))!;
    expect(plan.end_date).toBe("2027-01-10");
    const input = { recipeId: recipeA, date: "2027-01-10", mealType: "dinner", servings: null };
    expect(await addMeal(a.db, a.id, plan, input)).toEqual({ ok: true });
    const [meal] = await listPlannedMeals(a.db, planId);
    expect(meal).toMatchObject({ date: "2027-01-10", servings: 2, title: "Integration soup" });

    expect(await moveMeal(a.db, plan, meal!.id, { date: "2027-01-04", mealType: "lunch" })).toEqual({ ok: true });
    expect(await removeMeal(a.db, plan, meal!.id)).toEqual({ ok: true });
    expect(await listPlannedMeals(a.db, planId)).toEqual([]);
  });

  it("the database refuses a meal one day outside the plan", async () => {
    for (const date of ["2027-01-03", "2027-01-11"]) {
      const { error } = await a.client
        .from("planned_meals")
        .insert({ meal_plan_id: planId, recipe_id: recipeA, date, meal_type: "dinner", servings: 1 });
      expect(error?.code, date).toBe("23514");
    }
  });

  it("B cannot see A's plan or add, move or remove its meals", async () => {
    expect(await loadOwnPlan(b.db, b.id, planId)).toBeNull();
    const insert = await b.client
      .from("planned_meals")
      .insert({ meal_plan_id: planId, title: "Intruder", date: "2027-01-05", meal_type: "dinner", servings: 1 });
    expect(insert.error?.code).toBe("42501");
    expect(await deletePlan(b.db, b.id, planId)).toEqual({ ok: false, reason: "plan_not_found" });

    const plan = (await loadOwnPlan(a.db, a.id, planId))!;
    await addMeal(a.db, a.id, plan, { recipeId: recipeA, date: "2027-01-05", mealType: "dinner", servings: 1 });
    const [meal] = await listPlannedMeals(a.db, planId);
    const move = await b.client.from("planned_meals").update({ date: "2027-01-06" }).eq("id", meal!.id).select("id");
    expect(move.data).toEqual([]);
    const remove = await b.client.from("planned_meals").delete().eq("id", meal!.id).select("id");
    expect(remove.data).toEqual([]);
    expect(await listPlannedMeals(a.db, planId)).toHaveLength(1);
  });

  it("A cannot plan B's recipes, private or public (decision Q2)", async () => {
    const plan = (await loadOwnPlan(a.db, a.id, planId))!;
    for (const visibility of ["private", "public"] as const) {
      const bRecipe = ((await saveRecipe(b.db, null, { ...SOUP, title: `B ${visibility}`, visibility })) as { id: string })
        .id;
      expect(
        await addMeal(a.db, a.id, plan, { recipeId: bRecipe, date: "2027-01-06", mealType: "lunch", servings: null }),
        visibility,
      ).toEqual({ ok: false, reason: "recipe_not_allowed" });
    }
  });

  it("a second active plan over the same days is refused and points at the first", async () => {
    const overlap = await createPlan(a.db, a.id, {
      title: null,
      startDate: "2027-01-10",
      days: 3,
      weeklyBudget: null,
      householdSize: 2,
    });
    expect(overlap).toEqual({ ok: false, reason: "overlap", existingPlanId: planId });

    const nextWeek = await createPlan(a.db, a.id, {
      title: null,
      startDate: "2027-01-11",
      days: 7,
      weeklyBudget: null,
      householdSize: 2,
    });
    expect(nextWeek.ok).toBe(true);
    // Another user may plan the same days.
    const bPlan = await createPlan(b.db, b.id, {
      title: null,
      startDate: "2027-01-04",
      days: 7,
      weeklyBudget: null,
      householdSize: 1,
    });
    expect(bPlan.ok).toBe(true);
  });
});
