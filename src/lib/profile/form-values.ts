import { splitAllergies } from "@/lib/validation/profile";

/** Saved answers in form shape. Empty values mean "not answered". */
export type ProfileFormValues = {
  householdSize: string;
  mealTypes: string[];
  dietaryPreferences: string[];
  allergens: string[];
  otherFoodsToAvoid: string;
  cookingSkill: string;
  weeklyBudget: string;
  currency: string;
  cuisines: string[];
};

type StoredProfile = {
  household_size: number | null;
  meal_types: string[];
  dietary_preferences: string[];
  allergies: string[];
  cooking_skill: string | null;
  weekly_budget: number | null;
  currency: string | null;
  cuisines: string[];
};

/** Saved profile → form values. A new profile gives empty values: nothing preselected. */
export function toProfileFormValues(profile: StoredProfile | null): ProfileFormValues {
  const { allergens, otherFoodsToAvoid } = splitAllergies(profile?.allergies ?? []);
  return {
    householdSize: profile?.household_size != null ? String(Math.min(profile.household_size, 6)) : "",
    mealTypes: profile?.meal_types ?? [],
    dietaryPreferences: profile?.dietary_preferences ?? [],
    allergens,
    otherFoodsToAvoid: otherFoodsToAvoid.join(", "),
    cookingSkill: profile?.cooking_skill ?? "",
    weeklyBudget: profile?.weekly_budget != null ? String(profile.weekly_budget) : "",
    currency: profile?.currency ?? "",
    cuisines: profile?.cuisines ?? [],
  };
}
