import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { adminClient, createSignedInUser, readLocalSupabaseEnv } from "./local-supabase";

vi.mock("server-only", () => ({}));

const env = readLocalSupabaseEnv();
const admin = adminClient(env);
const created: string[] = [];

afterAll(async () => {
  for (const id of created) await admin.auth.admin.deleteUser(id);
});

describe("profiles under RLS (real local database)", () => {
  let a: Awaited<ReturnType<typeof createSignedInUser>>;
  let b: Awaited<ReturnType<typeof createSignedInUser>>;

  beforeAll(async () => {
    a = await createSignedInUser(env, admin, "int-a");
    b = await createSignedInUser(env, admin, "int-b");
    created.push(a.id, b.id);
  });

  it("a new profile starts with no onboarding answers", async () => {
    const { data } = await a.client
      .from("users_profiles")
      .select("household_size, meal_types, currency, cooking_skill, onboarding_completed_at")
      .eq("id", a.id)
      .single();
    expect(data).toEqual({
      household_size: null,
      meal_types: [],
      currency: null,
      cooking_skill: null,
      onboarding_completed_at: null,
    });
  });

  it("user A can update their own profile", async () => {
    const { data, error } = await a.client
      .from("users_profiles")
      .update({ household_size: 3, meal_types: ["dinner"] })
      .eq("id", a.id)
      .select("id");
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("user A cannot update or read user B's profile", async () => {
    const update = await a.client
      .from("users_profiles")
      .update({ household_size: 5, cooking_skill: "advanced" })
      .eq("id", b.id)
      .select("id");
    expect(update.data).toEqual([]);

    const read = await a.client.from("users_profiles").select("id").eq("id", b.id);
    expect(read.data).toEqual([]);

    const { data: bProfile } = await admin
      .from("users_profiles")
      .select("household_size, cooking_skill")
      .eq("id", b.id)
      .single();
    expect(bProfile).toEqual({ household_size: null, cooking_skill: null });
  });

  it("the database rejects a budget without a currency and unknown meals", async () => {
    const noCurrency = await a.client
      .from("users_profiles")
      .update({ weekly_budget: 50, currency: null })
      .eq("id", a.id);
    expect(noCurrency.error?.code).toBe("23514");

    const badMeal = await a.client.from("users_profiles").update({ meal_types: ["brunch"] }).eq("id", a.id);
    expect(badMeal.error?.code).toBe("23514");
  });
});

describe("account deletion", () => {
  it("deleteAuthUser removes the user and every row they own", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", env.url);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", env.anonKey);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", env.serviceRoleKey);
    const { deleteAuthUser } = await import("@/server/services/account-service");

    const c = await createSignedInUser(env, admin, "int-delete");
    created.push(c.id);

    const recipe = await c.client.from("recipes").insert({ title: "Soup" }).select("id").single();
    expect(recipe.error).toBeNull();
    await c.client.from("recipe_ingredients").insert({ recipe_id: recipe.data!.id, name: "water" });
    const plan = await c.client
      .from("meal_plans")
      .insert({ start_date: "2026-12-07", end_date: "2026-12-13" })
      .select("id")
      .single();
    expect(plan.error).toBeNull();
    await c.client.from("pantry_items").insert({ name: "rice" });
    await c.client.from("meal_logs").insert({ title: "Toast", log_date: "2026-12-07", meal_type: "breakfast" });

    expect(await deleteAuthUser(c.id)).toBe(true);

    const { data: user } = await admin.auth.admin.getUserById(c.id);
    expect(user.user).toBeNull();
    for (const [table, column] of [
      ["users_profiles", "id"],
      ["recipes", "owner_id"],
      ["meal_plans", "owner_id"],
      ["pantry_items", "user_id"],
      ["meal_logs", "user_id"],
    ] as const) {
      const { count } = await admin.from(table).select("*", { count: "exact", head: true }).eq(column as never, c.id as never);
      expect(count, table).toBe(0);
    }
    const { count: ingredients } = await admin
      .from("recipe_ingredients")
      .select("*", { count: "exact", head: true })
      .eq("recipe_id", recipe.data!.id);
    expect(ingredients).toBe(0);
    vi.unstubAllEnvs();
  });
});
