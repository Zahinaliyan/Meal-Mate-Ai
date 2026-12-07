import { CalendarDays, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { PlannedMealRow } from "@/server/data/dashboard";

const MEAL_LABEL: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

const STATUS_LABEL: Record<string, string> = {
  planned: "Planned",
  cooked: "Cooked",
  eaten: "Eaten",
  skipped: "Skipped",
};

export function TodaysMealsCard({ meals, hasPlan }: { meals: PlannedMealRow[]; hasPlan: boolean }) {
  return (
    <Card aria-labelledby="todays-meals-title">
      <CardHeader title="Today's meals" titleId="todays-meals-title" />
      {meals.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={hasPlan ? "Nothing planned for today" : "No meals planned yet"}
          description={
            hasPlan
              ? "Your plan has no meals for today. Add one to see it here."
              : "Plan your week and today's meals will show up here."
          }
          action={<ButtonLink href="/planner">Plan my week</ButtonLink>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {meals.map((meal) => (
            <li
              key={meal.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-sage-200 bg-cream-50 p-4"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-small font-semibold text-muted">
                  {MEAL_LABEL[meal.meal_type] ?? meal.meal_type}
                </span>
                <span className="font-semibold break-words">{meal.title ?? "Untitled meal"}</span>
                <span className="inline-flex items-center gap-1 text-small text-muted">
                  <Users aria-hidden="true" className="size-4" strokeWidth={1.5} />
                  {meal.servings} {meal.servings === 1 ? "serving" : "servings"}
                </span>
              </div>
              <Badge>{STATUS_LABEL[meal.status] ?? meal.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
