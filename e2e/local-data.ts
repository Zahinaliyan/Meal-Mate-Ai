import { execFileSync } from "node:child_process";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "../src/types/database";

/*
 * Test data for the LOCAL Supabase stack only. Rows are inserted as the test
 * user through the publishable (anon) key and their own session, so RLS
 * applies exactly as in the app: no service-role key is needed or read.
 */

let cached: { url: string; anonKey: string } | undefined;

function readLocalSupabase() {
  if (cached) return cached;
  // On Windows `npx` is `npx.cmd`, which Node can only start through a shell (fixed arguments only).
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const env: Record<string, string> = {};
  // Windows prints CRLF line endings.
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (match) env[match[1]!] = match[2]!;
  }
  const url = env.API_URL;
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) || !env.ANON_KEY) {
    throw new Error("E2E test data can only be written to the local Supabase stack.");
  }
  cached = { url, anonKey: env.ANON_KEY };
  return cached;
}

/** A Supabase client signed in as an existing test user. */
export async function signedInClient(email: string, password: string): Promise<SupabaseClient<Database>> {
  const { url, anonKey } = readLocalSupabase();
  const client = createClient<Database>(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`could not sign in test user: ${error.message}`);
  return client;
}

/** Today's date (YYYY-MM-DD) in UTC; the specs pin the browser to UTC too. */
export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Creates an active one-day plan for today with one dinner and the given shopping items. */
export async function createPlanForToday(
  client: SupabaseClient<Database>,
  input: { weeklyBudget: number | null; prices: (number | null)[]; pantryPrices?: number[] },
) {
  const today = todayUtc();
  const { data: plan, error } = await client
    .from("meal_plans")
    .insert({ title: "E2E week", start_date: today, end_date: today, status: "active", weekly_budget: input.weeklyBudget })
    .select("id")
    .single();
  if (error || !plan) throw new Error(`could not create plan: ${error?.message}`);

  const meal = await client
    .from("planned_meals")
    .insert({ meal_plan_id: plan.id, date: today, meal_type: "dinner", servings: 2, title: "Lentil soup" });
  if (meal.error) throw new Error(`could not create meal: ${meal.error.message}`);

  const items = [
    ...input.prices.map((price, index) => ({ name: `Item ${index + 1}`, estimated_price: price, is_pantry_item: false })),
    ...(input.pantryPrices ?? []).map((price, index) => ({
      name: `Pantry ${index + 1}`,
      estimated_price: price,
      is_pantry_item: true,
    })),
  ].map((item) => ({ ...item, meal_plan_id: plan.id }));
  if (items.length > 0) {
    const inserted = await client.from("shopping_list_items").insert(items);
    if (inserted.error) throw new Error(`could not create items: ${inserted.error.message}`);
  }
  return plan.id;
}

export async function setPlanBudget(client: SupabaseClient<Database>, planId: string, weeklyBudget: number | null) {
  const { error } = await client.from("meal_plans").update({ weekly_budget: weeklyBudget }).eq("id", planId);
  if (error) throw new Error(`could not update budget: ${error.message}`);
}

/** Saves a recipe for the signed-in test user through save_recipe (same path as the app). */
export async function createRecipe(
  client: SupabaseClient<Database>,
  input: { title: string; servings?: number; visibility?: "private" | "unlisted" | "public" },
) {
  const { data, error } = await client.rpc("save_recipe", {
    p_recipe_id: null as unknown as string,
    p_recipe: {
      title: input.title,
      servings: input.servings ?? 2,
      instructions: ["Cook it."],
      visibility: input.visibility ?? "private",
    },
    p_ingredients: [{ name: "Water", quantity: 1, unit: "l" }],
  });
  if (error || typeof data !== "string") throw new Error(`could not create recipe: ${error?.message}`);
  return data;
}
