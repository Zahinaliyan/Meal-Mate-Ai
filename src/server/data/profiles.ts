import "server-only";

import type { ProfileChanges } from "@/lib/validation/profile";
import type { SupabaseServerClient } from "@/server/auth/session";
import type { Database } from "@/types/database";

type ProfileRow = Database["public"]["Tables"]["users_profiles"]["Row"];
type ProfileUpdate = Database["public"]["Tables"]["users_profiles"]["Update"];

export type Profile = Pick<
  ProfileRow,
  | "household_size"
  | "meal_types"
  | "dietary_preferences"
  | "allergies"
  | "cooking_skill"
  | "weekly_budget"
  | "currency"
  | "cuisines"
  | "onboarding_completed_at"
>;

const PROFILE_COLUMNS =
  "household_size, meal_types, dietary_preferences, allergies, cooking_skill, weekly_budget, currency, cuisines, onboarding_completed_at";

/** Reads one profile. RLS also limits this to the signed-in user's own row. */
export async function getProfile(
  supabase: SupabaseServerClient,
  userId: string,
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("users_profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load the profile.");
  return data;
}

export function toProfileUpdate(changes: ProfileChanges): ProfileUpdate {
  const update: ProfileUpdate = {};
  if (changes.householdSize !== undefined) update.household_size = changes.householdSize;
  if (changes.mealTypes !== undefined) update.meal_types = changes.mealTypes;
  if (changes.dietaryPreferences !== undefined)
    update.dietary_preferences = changes.dietaryPreferences;
  if (changes.allergies !== undefined) update.allergies = changes.allergies;
  if (changes.cookingSkill !== undefined) update.cooking_skill = changes.cookingSkill;
  if (changes.weeklyBudget !== undefined) update.weekly_budget = changes.weeklyBudget;
  if (changes.currency !== undefined) update.currency = changes.currency;
  if (changes.cuisines !== undefined) update.cuisines = changes.cuisines;
  return update;
}

/**
 * Updates the given user's profile and reports whether exactly one row
 * changed. Callers pass the id from getUser(), never from the client; RLS
 * independently blocks writes to anyone else's row.
 */
export async function updateProfile(
  supabase: SupabaseServerClient,
  userId: string,
  update: ProfileUpdate,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("users_profiles")
    .update(update)
    .eq("id", userId)
    .select("id");
  if (error) return false;
  return data.length === 1;
}
