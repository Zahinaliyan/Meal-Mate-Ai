import { z } from "zod";

import { MEAL_TYPES, values } from "@/lib/profile/options";
import { formatShortDate, isDateInPlan, isIsoDate, MAX_PLAN_DAYS, MIN_PLAN_DAYS } from "@/lib/planner/dates";
import { weeklyBudgetField } from "@/lib/validation/profile";

/*
 * Planner schemas, shared by the planner forms (browser) and the server
 * actions. They never accept an owner or user id. The plan's date range comes
 * from the database on the server (and from the page in the browser), never
 * from the submitted form.
 */

export const PLAN_LIMITS = { title: 200, servingsMax: 100 } as const;

const isoDateField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, { error: `Choose the ${label}.`, abort: true })
    .refine(isIsoDate, { error: `Enter the ${label} as a real date.` });

export const createPlanSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .max(PLAN_LIMITS.title, { error: `Plan names can be at most ${PLAN_LIMITS.title} characters.` })
    .transform((v) => (v === "" ? null : v)),
  startDate: isoDateField("start date"),
  days: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v), { error: "Choose how many days to plan.", abort: true })
    .transform(Number)
    .refine((v) => v >= MIN_PLAN_DAYS && v <= MAX_PLAN_DAYS, {
      error: `A plan covers ${MIN_PLAN_DAYS} to ${MAX_PLAN_DAYS} days.`,
    }),
  weeklyBudget: weeklyBudgetField,
});

export const CREATE_PLAN_FIELDS = ["title", "startDate", "days", "weeklyBudget"] as const;

const servingsField = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d+$/.test(v), { error: "Enter servings as a whole number.", abort: true })
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || v >= 1, { error: "Servings must be at least 1.", abort: true })
  .refine((v) => v === null || v <= PLAN_LIMITS.servingsMax, {
    error: `Servings must be at most ${PLAN_LIMITS.servingsMax}.`,
  });

const mealTypeField = z.enum(values(MEAL_TYPES), { error: "Choose breakfast, lunch, dinner or snack." });

type PlanRange = { start_date: string; end_date: string };

/** The date of a planned meal must fall inside its plan (both ends included). */
function dateInPlanField(plan: PlanRange) {
  return isoDateField("day").refine((date) => isDateInPlan(date, plan), {
    error: `Choose a day from ${formatShortDate(plan.start_date)} to ${formatShortDate(plan.end_date)}.`,
  });
}

/** Adding a meal: one of my recipes, a day in this plan, a meal type, optional servings. */
export function addMealSchema(plan: PlanRange) {
  return z.strictObject({
    recipeId: z.uuid({ error: "Choose a recipe." }),
    date: dateInPlanField(plan),
    mealType: mealTypeField,
    servings: servingsField,
  });
}

export const ADD_MEAL_FIELDS = ["recipeId", "date", "mealType", "servings"] as const;

/** Moving a meal: a new day (inside the plan) and meal type. */
export function moveMealSchema(plan: PlanRange) {
  return z.strictObject({ date: dateInPlanField(plan), mealType: mealTypeField });
}

export const MOVE_MEAL_FIELDS = ["date", "mealType"] as const;

/** Ids that arrive bound to an action (not typed by the user) are still checked. */
export const idSchema = z.uuid();
