import { ArrowLeft, BookOpen, CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ConfirmDeleteButton } from "@/components/forms/confirm-delete-button";
import { AddMealForm } from "@/components/planner/add-meal-form";
import { MealActions } from "@/components/planner/meal-actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { dateInTimeZone } from "@/lib/dates/time-zone";
import { formatCents } from "@/lib/format/money";
import { formatPlanRange, formatShortDate, isDateInPlan, planDates } from "@/lib/planner/dates";
import { groupMealsByDay, planDisplayName } from "@/lib/planner/plans";
import { mealTypeLabel } from "@/lib/recipes/labels";
import { idSchema } from "@/lib/validation/meal-plan";
import { deletePlanAction } from "@/server/actions/meal-plans";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getOwnPlan, listPlannedMeals } from "@/server/data/meal-plans";
import { listRecipeOptions } from "@/server/data/recipes";
import { getRequestTimeZone } from "@/server/request/time-zone";

export const metadata: Metadata = { title: "Plan · MealMate AI" };

export default async function PlanPage({ params, searchParams }: PageProps<"/planner/[planId]">) {
  const { user, supabase, profile } = await requireOnboardedUser();
  const { planId } = await params;
  const id = idSchema.safeParse(planId);
  if (!id.success) notFound();
  const plan = await getOwnPlan(supabase, user.id, id.data);
  if (!plan) notFound();

  const [meals, recipes, timeZone, query] = await Promise.all([
    listPlannedMeals(supabase, plan.id),
    listRecipeOptions(supabase, user.id),
    getRequestTimeZone(),
    searchParams,
  ]);
  const today = dateInTimeZone(new Date(), timeZone);
  const days = groupMealsByDay(planDates(plan.start_date, plan.end_date), meals);
  const planRange = { id: plan.id, start_date: plan.start_date, end_date: plan.end_date };
  const name = planDisplayName(plan);

  return (
    <div className="flex flex-col gap-6">
      <p>
        <ButtonLink href="/planner" variant="ghost" size="sm" icon={<ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />}>
          All plans
        </ButtonLink>
      </p>
      {query.created === "1" ? <Alert variant="success">Plan created. Now add some meals.</Alert> : null}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">{name}</h1>
          <p className="text-muted">
            {plan.title ? `${formatPlanRange(plan)} · ` : ""}
            {meals.length === 1 ? "1 meal planned" : `${meals.length} meals planned`}
            {plan.weekly_budget !== null
              ? ` · Budget ${formatCents(Math.round(plan.weekly_budget * 100), profile.currency)}`
              : ""}
          </p>
        </div>
        <ConfirmDeleteButton
          action={deletePlanAction.bind(null, plan.id)}
          label="Delete plan"
          size="sm"
          title="Delete this plan?"
          description={`“${name}” and all of its planned meals will be removed. Your recipes stay. This cannot be undone.`}
          confirmLabel="Delete plan"
        />
      </header>

      <Card>
        {recipes.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            headingLevel={2}
            title="Add a recipe first"
            description="Plans are built from your own recipes. Add one, then come back to plan it."
            action={<ButtonLink href="/recipes/new">Add a recipe</ButtonLink>}
          />
        ) : (
          <AddMealForm
            plan={planRange}
            recipes={recipes}
            defaultDate={isDateInPlan(today, plan) ? today : plan.start_date}
          />
        )}
      </Card>

      <section aria-labelledby="week-heading" className="flex flex-col gap-4">
        <h2 id="week-heading" className="text-h2">
          Your week
        </h2>
        {meals.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarDays}
              title="No meals planned yet"
              description="Use “Add a meal” to put a recipe on a day."
            />
          </Card>
        ) : null}
        <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {days.map((day) => (
            <li key={day.date}>
              <Card as="article" aria-labelledby={`day-${day.date}`} className="flex h-full flex-col gap-3">
                <h3 id={`day-${day.date}`} className="flex flex-wrap items-center gap-2 text-h3">
                  {formatShortDate(day.date)}
                  {day.date === today ? <Badge variant="pantry">Today</Badge> : null}
                </h3>
                {day.meals.length === 0 ? (
                  <p className="text-small text-muted">Nothing planned.</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {day.meals.map((meal) => {
                      const title = meal.title ?? meal.recipe?.title ?? "Untitled meal";
                      return (
                        <li key={meal.id} className="flex flex-col gap-2 rounded-sm border border-sage-200 p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge>{mealTypeLabel(meal.meal_type) ?? meal.meal_type}</Badge>
                            <span className="text-small text-muted">
                              {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
                            </span>
                          </div>
                          {meal.recipe_id ? (
                            <Link href={`/recipes/${meal.recipe_id}`} className="font-semibold text-forest-900 hover:text-terracotta-600">
                              {title}
                            </Link>
                          ) : (
                            <span className="font-semibold">{title}</span>
                          )}
                          <MealActions
                            plan={planRange}
                            meal={{ id: meal.id, title, date: meal.date, meal_type: meal.meal_type }}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
