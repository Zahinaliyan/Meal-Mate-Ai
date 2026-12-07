import { formatPlanRange } from "@/lib/planner/dates";

type PlanLike = { title: string | null; start_date: string; end_date: string; status: string };

/** The plan's own name, or its dates. */
export function planDisplayName(plan: PlanLike): string {
  return plan.title ?? formatPlanRange(plan);
}

/**
 * The plan to show first: the active plan covering today, else the next
 * active plan to start, else null. Plans are compared by date only.
 */
export function pickCurrentPlan<T extends PlanLike>(plans: readonly T[], today: string): T | null {
  const active = plans.filter((plan) => plan.status === "active");
  const covering = active.find((plan) => plan.start_date <= today && today <= plan.end_date);
  if (covering) return covering;
  const upcoming = active.filter((plan) => plan.start_date > today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  return upcoming[0] ?? null;
}

const MEAL_ORDER: Record<string, number> = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };

/** Groups meals by day (every plan day present, even when empty), breakfast to snack within a day. */
export function groupMealsByDay<T extends { date: string; meal_type: string }>(
  days: readonly string[],
  meals: readonly T[],
): { date: string; meals: T[] }[] {
  return days.map((date) => ({
    date,
    meals: meals
      .filter((meal) => meal.date === date)
      .sort((a, b) => (MEAL_ORDER[a.meal_type] ?? 9) - (MEAL_ORDER[b.meal_type] ?? 9)),
  }));
}
