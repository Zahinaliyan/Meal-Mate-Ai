/**
 * Fixed onboarding and settings choices (D3). Values are what the database
 * stores; labels are what users see. Safe to import from client components.
 */
export type Option<T extends string = string> = { value: T; label: string };

export const HOUSEHOLD_SIZES = [
  { value: "1", label: "1 person" },
  { value: "2", label: "2 people" },
  { value: "3", label: "3 people" },
  { value: "4", label: "4 people" },
  { value: "5", label: "5 people" },
  { value: "6", label: "6 or more people" },
] as const satisfies readonly Option[];
export const HOUSEHOLD_SIZE_MIN = 1;
/** "6 or more" is stored as 6. */
export const HOUSEHOLD_SIZE_MAX = 6;

export const MEAL_TYPES = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snacks" },
] as const satisfies readonly Option[];

export const DIETARY_PREFERENCES = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "pescatarian", label: "Pescatarian" },
  { value: "gluten-free", label: "Gluten-free" },
  { value: "dairy-free", label: "Dairy-free" },
  { value: "halal", label: "Halal" },
  { value: "kosher", label: "Kosher" },
] as const satisfies readonly Option[];

export const ALLERGENS = [
  { value: "peanuts", label: "Peanuts" },
  { value: "tree-nuts", label: "Tree nuts" },
  { value: "milk", label: "Milk" },
  { value: "eggs", label: "Eggs" },
  { value: "fish", label: "Fish" },
  { value: "shellfish", label: "Shellfish" },
  { value: "wheat", label: "Wheat" },
  { value: "soy", label: "Soy" },
  { value: "sesame", label: "Sesame" },
] as const satisfies readonly Option[];
/** Free-text "other foods to avoid" limits. */
export const OTHER_AVOID_MAX_ITEMS = 10;
export const OTHER_AVOID_MAX_LENGTH = 50;

export const COOKING_SKILLS = [
  { value: "beginner", label: "Beginner: simple recipes, few steps" },
  { value: "intermediate", label: "Intermediate: comfortable with most recipes" },
  { value: "advanced", label: "Advanced: happy with complex techniques" },
] as const satisfies readonly Option[];

export const CUISINES = [
  { value: "american", label: "American" },
  { value: "chinese", label: "Chinese" },
  { value: "french", label: "French" },
  { value: "greek", label: "Greek" },
  { value: "indian", label: "Indian" },
  { value: "italian", label: "Italian" },
  { value: "japanese", label: "Japanese" },
  { value: "korean", label: "Korean" },
  { value: "mexican", label: "Mexican" },
  { value: "middle-eastern", label: "Middle Eastern" },
  { value: "thai", label: "Thai" },
  { value: "vietnamese", label: "Vietnamese" },
] as const satisfies readonly Option[];

export const CURRENCIES = [
  { value: "USD", label: "USD – US dollar" },
  { value: "EUR", label: "EUR – Euro" },
  { value: "GBP", label: "GBP – British pound" },
  { value: "CAD", label: "CAD – Canadian dollar" },
  { value: "AUD", label: "AUD – Australian dollar" },
  { value: "NZD", label: "NZD – New Zealand dollar" },
  { value: "INR", label: "INR – Indian rupee" },
  { value: "SGD", label: "SGD – Singapore dollar" },
  { value: "MYR", label: "MYR – Malaysian ringgit" },
  { value: "IDR", label: "IDR – Indonesian rupiah" },
] as const satisfies readonly Option[];
/** Matches the database column numeric(10, 2). */
export const WEEKLY_BUDGET_MAX = 99_999_999.99;

export function values<T extends string>(options: readonly { value: T }[]): [T, ...T[]] {
  return options.map((option) => option.value) as [T, ...T[]];
}
