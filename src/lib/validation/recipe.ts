import { z } from "zod";

import { MEAL_TYPES, values } from "@/lib/profile/options";
import { pickFormFields, pickFormList, type FieldErrors } from "@/lib/validation/form";

/*
 * Recipe schemas, shared by the recipe form (browser) and the server actions.
 * They take form-shaped input (strings, and ingredient rows read from repeated
 * fields) and output database-ready values. None accepts an owner or user id:
 * the database function always saves the recipe for the signed-in user.
 */

export const RECIPE_LIMITS = {
  title: 200,
  description: 2000,
  servingsMax: 100,
  minutesMax: 1440,
  stepsMax: 50,
  stepLength: 1000,
  ingredientsMax: 50,
  ingredientName: 200,
  unit: 50,
  quantityMax: 100_000,
} as const;

export const RECIPE_VISIBILITIES = [
  { value: "private", label: "Private", description: "Only you can see it." },
  {
    value: "unlisted",
    label: "Unlisted",
    description: "Only you can see it for now. Share links come later.",
  },
  { value: "public", label: "Public", description: "Any signed-in cook could see it once recipe discovery arrives." },
] as const;

export type RecipeVisibility = (typeof RECIPE_VISIBILITIES)[number]["value"];
export type MealType = (typeof MEAL_TYPES)[number]["value"];

/** A whole number from a form string; empty means "not set" unless required. */
function wholeNumber(label: string, { min, max, required }: { min: number; max: number; required: boolean }) {
  return z
    .string()
    .trim()
    .refine((v) => v !== "" || !required, { error: `Enter the ${label}.`, abort: true })
    .refine((v) => v === "" || /^\d+$/.test(v), { error: `Enter the ${label} as a whole number.`, abort: true })
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || v >= min, { error: `The ${label} must be at least ${min}.`, abort: true })
    .refine((v) => v === null || v <= max, { error: `The ${label} must be at most ${max}.` });
}

const servingsField = wholeNumber("servings", { min: 1, max: RECIPE_LIMITS.servingsMax, required: true }).transform(
  (v) => v as number,
);

const minutesField = (label: string) => wholeNumber(label, { min: 0, max: RECIPE_LIMITS.minutesMax, required: false });

/** One step per line; blank lines are ignored. At least one step (PRD 6.3). */
const instructionsField = z
  .string()
  .transform((text) =>
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )
  .pipe(
    z
      .array(
        z.string().max(RECIPE_LIMITS.stepLength, {
          error: `Each step must be at most ${RECIPE_LIMITS.stepLength} characters.`,
        }),
      )
      .min(1, { error: "Add at least one step." })
      .max(RECIPE_LIMITS.stepsMax, { error: `Add at most ${RECIPE_LIMITS.stepsMax} steps.` }),
  );

const quantityField = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d+(\.\d{1,4})?$/.test(v), {
    error: "Enter a quantity like 2 or 0.5.",
    abort: true,
  })
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || v <= RECIPE_LIMITS.quantityMax, { error: "Enter a smaller quantity." });

export const ingredientSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, { error: "Enter the ingredient name." })
    .max(RECIPE_LIMITS.ingredientName, {
      error: `Ingredient names can be at most ${RECIPE_LIMITS.ingredientName} characters.`,
    }),
  quantity: quantityField,
  unit: z
    .string()
    .trim()
    .max(RECIPE_LIMITS.unit, { error: `Units can be at most ${RECIPE_LIMITS.unit} characters.` })
    .transform((v) => (v === "" ? null : v)),
});

export const recipeFormSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1, { error: "Enter a recipe name." })
    .max(RECIPE_LIMITS.title, { error: `Recipe names can be at most ${RECIPE_LIMITS.title} characters.` }),
  description: z
    .string()
    .trim()
    .max(RECIPE_LIMITS.description, {
      error: `The description can be at most ${RECIPE_LIMITS.description} characters.`,
    })
    .transform((v) => (v === "" ? null : v)),
  servings: servingsField,
  prepMinutes: minutesField("prep time"),
  cookMinutes: minutesField("cook time"),
  instructions: instructionsField,
  mealType: z
    .union([z.literal(""), z.enum(values(MEAL_TYPES))], { error: "Choose a meal type from the list." })
    .transform((v) => (v === "" ? null : v)),
  visibility: z.enum(["private", "unlisted", "public"], { error: "Choose who can see this recipe." }),
  ingredients: z
    .array(ingredientSchema)
    .min(1, { error: "Add at least one ingredient." })
    .max(RECIPE_LIMITS.ingredientsMax, { error: `Add at most ${RECIPE_LIMITS.ingredientsMax} ingredients.` }),
});

export type RecipeFormValues = z.output<typeof recipeFormSchema>;

export const RECIPE_FIELDS = [
  "title",
  "description",
  "servings",
  "prepMinutes",
  "cookMinutes",
  "instructions",
  "mealType",
  "visibility",
] as const;

/** Names of the repeated ingredient inputs (one of each per row, in order). */
export const INGREDIENT_FIELDS = {
  name: "ingredientName",
  quantity: "ingredientQuantity",
  unit: "ingredientUnit",
} as const;

/**
 * Reads the recipe form. Ingredient rows come from repeated inputs; rows left
 * completely empty are ignored, so a spare blank row never blocks saving.
 */
export function readRecipeForm(formData: FormData) {
  const names = pickFormList(formData, INGREDIENT_FIELDS.name);
  const quantities = pickFormList(formData, INGREDIENT_FIELDS.quantity);
  const units = pickFormList(formData, INGREDIENT_FIELDS.unit);
  const rows = Math.max(names.length, quantities.length, units.length);
  const ingredients = Array.from({ length: rows }, (_, i) => ({
    name: names[i] ?? "",
    quantity: quantities[i] ?? "",
    unit: units[i] ?? "",
  })).filter((row) => row.name.trim() !== "" || row.quantity.trim() !== "" || row.unit.trim() !== "");
  return { ...pickFormFields(formData, RECIPE_FIELDS), ingredients };
}

/**
 * Field errors keyed by full path, so each ingredient row can show its own
 * message: "title", "ingredients" (the list), "ingredients.2.name" (a row).
 */
export function recipeFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

/** The JSON payload for the save_recipe database function. */
export function toSaveRecipePayload(values: RecipeFormValues) {
  return {
    recipe: {
      title: values.title,
      description: values.description,
      servings: values.servings,
      prep_minutes: values.prepMinutes,
      cook_minutes: values.cookMinutes,
      instructions: values.instructions,
      meal_type: values.mealType,
      visibility: values.visibility,
    },
    ingredients: values.ingredients.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
    })),
  };
}

/** Search and filter options for the recipe list (from the URL). */
export const recipeListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .catch("")
    .default(""),
  mealType: z.enum(values(MEAL_TYPES)).optional().catch(undefined),
  visibility: z.enum(["private", "unlisted", "public"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
});

export type RecipeListQuery = z.output<typeof recipeListQuerySchema>;

/** Escapes LIKE wildcards so a search for "50%" matches the text "50%". */
export function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
