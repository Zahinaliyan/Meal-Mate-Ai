import { RECIPE_VISIBILITIES } from "@/lib/validation/recipe";

/** Display labels for recipe and planned-meal values (singular, unlike the onboarding "Snacks"). */
export const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export const MEAL_TYPE_OPTIONS = Object.entries(MEAL_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export function mealTypeLabel(value: string | null | undefined): string | null {
  return value ? (MEAL_TYPE_LABELS[value] ?? null) : null;
}

export function visibilityLabel(value: string): string {
  return RECIPE_VISIBILITIES.find((option) => option.value === value)?.label ?? value;
}

/** "Prep 10 min · Cook 25 min", or null when neither is set. */
export function formatRecipeTimes(prep: number | null, cook: number | null): string | null {
  const parts = [prep !== null ? `Prep ${prep} min` : null, cook !== null ? `Cook ${cook} min` : null].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** "300 g", "2", or "" for an ingredient amount. */
export function formatAmount(quantity: number | null, unit: string | null): string {
  return [quantity !== null ? String(quantity) : null, unit].filter(Boolean).join(" ");
}
