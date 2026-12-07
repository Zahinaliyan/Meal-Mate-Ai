import { z } from "zod";

import {
  ALLERGENS,
  COOKING_SKILLS,
  CUISINES,
  CURRENCIES,
  DIETARY_PREFERENCES,
  HOUSEHOLD_SIZES,
  MEAL_TYPES,
  OTHER_AVOID_MAX_ITEMS,
  OTHER_AVOID_MAX_LENGTH,
  WEEKLY_BUDGET_MAX,
  values,
} from "@/lib/profile/options";

/*
 * Profile / onboarding schemas, shared by the onboarding steps, the settings
 * page and the server actions. They take form-shaped input (strings and
 * string arrays from FormData) and output database-ready values.
 *
 * None of them accepts a user id: the server always writes the signed-in
 * user's own profile.
 */

function uniqueList<T extends string>(options: readonly { value: T }[], label: string) {
  return z
    .array(z.enum(values(options), { error: `Choose ${label} from the list.` }))
    .max(options.length, { error: `Too many ${label} selected.` })
    .refine((list) => new Set(list).size === list.length, {
      error: `Each ${label.replace(/s$/, "")} can be chosen only once.`,
    });
}

export const householdSizeField = z
  .enum(values(HOUSEHOLD_SIZES), { error: "Choose how many people you cook for." })
  .transform(Number);

export const mealTypesField = uniqueList(MEAL_TYPES, "meals").min(1, {
  error: "Choose at least one meal to plan.",
});

export const dietaryPreferencesField = uniqueList(DIETARY_PREFERENCES, "diets");

export const allergensField = uniqueList(ALLERGENS, "allergens");

/** Free text, comma- or line-separated, e.g. "mushrooms, coriander". */
export const otherFoodsToAvoidField = z
  .string()
  .max(OTHER_AVOID_MAX_ITEMS * (OTHER_AVOID_MAX_LENGTH + 2), {
    error: "That list is too long.",
  })
  .transform((text) => {
    const seen = new Set<string>();
    const items: string[] = [];
    for (const piece of text.split(/[,\n]/)) {
      const item = piece.trim().replace(/\s+/g, " ");
      const key = item.toLowerCase();
      if (item && !seen.has(key)) {
        seen.add(key);
        items.push(item);
      }
    }
    return items;
  })
  .pipe(
    z
      .array(
        z.string().max(OTHER_AVOID_MAX_LENGTH, {
          error: `Each food to avoid must be at most ${OTHER_AVOID_MAX_LENGTH} characters.`,
        }),
      )
      .max(OTHER_AVOID_MAX_ITEMS, {
        error: `List at most ${OTHER_AVOID_MAX_ITEMS} other foods to avoid.`,
      }),
  );

export const cookingSkillField = z.enum(values(COOKING_SKILLS), {
  error: "Choose your cooking skill.",
});

export const cuisinesField = uniqueList(CUISINES, "cuisines");

/** Empty means "no budget". Negative amounts are rejected with their own message. */
export const weeklyBudgetField = z
  .string()
  .trim()
  .max(20, { error: "Enter a smaller amount.", abort: true })
  .refine((v) => !v.startsWith("-"), { error: "Budget cannot be negative.", abort: true })
  .refine((v) => v === "" || /^\d+(\.\d{1,2})?$/.test(v), {
    error: "Enter an amount like 75 or 75.50.",
    abort: true,
  })
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || v <= WEEKLY_BUDGET_MAX, { error: "Enter a smaller amount." });

export const currencyField = z
  .union([z.literal(""), z.enum(values(CURRENCIES), { error: "Choose a currency from the list." })])
  .transform((v) => (v === "" ? null : v));

// ----- Onboarding steps (one question per screen) ---------------------------

export const householdStepSchema = z.strictObject({ householdSize: householdSizeField });
export const mealsStepSchema = z.strictObject({ mealTypes: mealTypesField });
export const dietStepSchema = z.strictObject({ dietaryPreferences: dietaryPreferencesField });
export const allergiesStepSchema = z
  .strictObject({ allergens: allergensField, otherFoodsToAvoid: otherFoodsToAvoidField })
  .transform(({ allergens, otherFoodsToAvoid }) => ({
    allergies: mergeAllergies(allergens, otherFoodsToAvoid),
  }));
export const skillStepSchema = z.strictObject({ cookingSkill: cookingSkillField });
export const budgetStepSchema = z
  .strictObject({ weeklyBudget: weeklyBudgetField, currency: currencyField })
  .refine((v) => v.weeklyBudget === null || v.currency !== null, {
    error: "Choose the currency for your budget.",
    path: ["currency"],
  });
export const cuisinesStepSchema = z.strictObject({ cuisines: cuisinesField });

/** Settings edits every onboarding answer at once. */
export const profileSettingsSchema = z
  .strictObject({
    householdSize: householdSizeField,
    mealTypes: mealTypesField,
    dietaryPreferences: dietaryPreferencesField,
    allergens: allergensField,
    otherFoodsToAvoid: otherFoodsToAvoidField,
    cookingSkill: cookingSkillField,
    weeklyBudget: weeklyBudgetField,
    currency: currencyField,
    cuisines: cuisinesField,
  })
  .refine((v) => v.weeklyBudget === null || v.currency !== null, {
    error: "Choose the currency for your budget.",
    path: ["currency"],
  })
  .transform(({ allergens, otherFoodsToAvoid, ...rest }) => ({
    ...rest,
    allergies: mergeAllergies(allergens, otherFoodsToAvoid),
  }));

/** Known allergens first, then free-text foods that are not already listed. */
export function mergeAllergies(allergens: readonly string[], other: readonly string[]): string[] {
  const merged = [...allergens];
  const seen = new Set(allergens.map((a) => a.toLowerCase()));
  for (const item of other) {
    if (!seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      merged.push(item);
    }
  }
  return merged;
}

/** Splits a stored allergies list back into known allergens and free text. */
export function splitAllergies(allergies: readonly string[]) {
  const known = new Set<string>(values(ALLERGENS));
  return {
    allergens: allergies.filter((a) => known.has(a)),
    otherFoodsToAvoid: allergies.filter((a) => !known.has(a)),
  };
}

// ----- Step registry --------------------------------------------------------

export const ONBOARDING_STEPS = [
  "household",
  "meals",
  "diet",
  "allergies",
  "skill",
  "budget",
  "cuisines",
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
export const onboardingStepSchema = z.enum(ONBOARDING_STEPS);

/** D2: these steps must be answered; the rest can be skipped. */
export const REQUIRED_STEPS: ReadonlySet<OnboardingStep> = new Set(["household", "meals", "skill"]);

/** Form field names per step: also the list of values the server reads. */
export const STEP_FIELDS = {
  household: { single: ["householdSize"], lists: [] },
  meals: { single: [], lists: ["mealTypes"] },
  diet: { single: [], lists: ["dietaryPreferences"] },
  allergies: { single: ["otherFoodsToAvoid"], lists: ["allergens"] },
  skill: { single: ["cookingSkill"], lists: [] },
  budget: { single: ["weeklyBudget", "currency"], lists: [] },
  cuisines: { single: [], lists: ["cuisines"] },
} as const satisfies Record<OnboardingStep, { single: readonly string[]; lists: readonly string[] }>;

export const STEP_SCHEMAS = {
  household: householdStepSchema,
  meals: mealsStepSchema,
  diet: dietStepSchema,
  allergies: allergiesStepSchema,
  skill: skillStepSchema,
  budget: budgetStepSchema,
  cuisines: cuisinesStepSchema,
} as const;

export const SETTINGS_FIELDS = {
  single: ["householdSize", "otherFoodsToAvoid", "cookingSkill", "weeklyBudget", "currency"],
  lists: ["mealTypes", "dietaryPreferences", "allergens", "cuisines"],
} as const;

/** Profile changes in app terms; the data layer maps them to columns. */
export type ProfileChanges = Partial<{
  householdSize: number;
  mealTypes: string[];
  dietaryPreferences: string[];
  allergies: string[];
  cookingSkill: string;
  weeklyBudget: number | null;
  currency: string | null;
  cuisines: string[];
}>;
