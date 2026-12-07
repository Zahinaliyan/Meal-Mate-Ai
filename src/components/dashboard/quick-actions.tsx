import { CalendarDays, ChefHat, MessageCircleQuestion, NotebookPen, ShoppingBasket } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";

const ICON = "size-5";

/** One primary action (Plan my week), the rest secondary (Design.md §1). */
export function QuickActions() {
  return (
    <Card aria-labelledby="quick-actions-title">
      <CardHeader title="Quick actions" titleId="quick-actions-title" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <ButtonLink href="/planner" fullWidth icon={<CalendarDays aria-hidden="true" className={ICON} strokeWidth={1.5} />}>
          Plan my week
        </ButtonLink>
        <ButtonLink href="/recipes/new" variant="ghost" fullWidth icon={<ChefHat aria-hidden="true" className={ICON} strokeWidth={1.5} />}>
          Add a recipe
        </ButtonLink>
        <ButtonLink href="/shopping-list" variant="ghost" fullWidth icon={<ShoppingBasket aria-hidden="true" className={ICON} strokeWidth={1.5} />}>
          View shopping list
        </ButtonLink>
        <ButtonLink href="/tracker" variant="ghost" fullWidth icon={<NotebookPen aria-hidden="true" className={ICON} strokeWidth={1.5} />}>
          Log a meal
        </ButtonLink>
        <ButtonLink href="/assistant" variant="ghost" fullWidth icon={<MessageCircleQuestion aria-hidden="true" className={ICON} strokeWidth={1.5} />}>
          Ask for cooking help
        </ButtonLink>
      </div>
    </Card>
  );
}
