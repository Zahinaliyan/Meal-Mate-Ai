import "server-only";

import type { SupabaseServerClient } from "@/server/auth/session";

/*
 * Read-only dashboard queries. Every query runs as the signed-in user under
 * RLS, and plan queries also filter by owner_id from getUser() (never from
 * the client). Errors throw: the dashboard's error.tsx shows a retry.
 */

export type PlanRow = {
  id: string;
  title: string | null;
  start_date: string;
  end_date: string;
  status: string;
  weekly_budget: number | null;
};

export type PlannedMealRow = {
  id: string;
  title: string | null;
  meal_type: string;
  servings: number;
  status: string;
  estimated_cost: number | null;
};

export type ShoppingItemRow = {
  is_purchased: boolean;
  is_pantry_item: boolean;
  estimated_price: number | null;
};

/** Plans of this user whose dates include `date` (YYYY-MM-DD), newest first. */
export async function getPlansCoveringDate(
  supabase: SupabaseServerClient,
  userId: string,
  date: string,
): Promise<PlanRow[]> {
  const { data, error } = await supabase
    .from("meal_plans")
    .select("id, title, start_date, end_date, status, weekly_budget")
    .eq("owner_id", userId)
    .lte("start_date", date)
    .gte("end_date", date)
    .order("start_date", { ascending: false })
    .limit(10);
  if (error) throw new Error("Could not load meal plans.");
  return data;
}

export async function getPlannedMealsOn(
  supabase: SupabaseServerClient,
  planId: string,
  date: string,
): Promise<PlannedMealRow[]> {
  const { data, error } = await supabase
    .from("planned_meals")
    .select("id, title, meal_type, servings, status, estimated_cost")
    .eq("meal_plan_id", planId)
    .eq("date", date)
    .limit(20);
  if (error) throw new Error("Could not load today's meals.");
  return data;
}

export async function getShoppingItems(
  supabase: SupabaseServerClient,
  planId: string,
): Promise<ShoppingItemRow[]> {
  const { data, error } = await supabase
    .from("shopping_list_items")
    .select("is_purchased, is_pantry_item, estimated_price")
    .eq("meal_plan_id", planId)
    .limit(500);
  if (error) throw new Error("Could not load the shopping list.");
  return data;
}
