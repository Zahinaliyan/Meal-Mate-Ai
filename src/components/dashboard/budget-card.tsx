import { Wallet } from "lucide-react";

import { StatusPill } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { ROUTES } from "@/lib/auth/routes";
import { toCents, type BudgetSummary } from "@/lib/budget/budget-status";
import { BUDGET_STATUS_VIEW } from "@/lib/budget/budget-view";
import { formatCents } from "@/lib/format/money";

/**
 * Weekly budget summary (Design.md §6 BudgetProgress). Status is shown as
 * text + icon + colour; a missing price is "Estimate unavailable", never $0.
 * Budget warnings never block anything.
 */
export function BudgetCard({
  budget,
  profileBudget,
  currency,
}: {
  budget: BudgetSummary | null;
  profileBudget: number | null;
  currency: string | null;
}) {
  const header = <CardHeader title="Weekly budget" titleId="budget-title" />;

  // No weekly budget anywhere: invite the user to set one.
  if ((budget === null && profileBudget === null) || budget?.status === "no_budget") {
    return (
      <Card aria-labelledby="budget-title">
        {header}
        <EmptyState
          icon={Wallet}
          title="No weekly budget yet"
          description="Set a weekly grocery budget to see how your plan compares."
          action={
            <ButtonLink href={ROUTES.settings} variant="secondary">
              Set a budget
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  // A budget but no plan this week: show the budget, nothing spent yet.
  if (budget === null) {
    const cents = toCents(profileBudget) ?? 0;
    return (
      <Card aria-labelledby="budget-title">
        {header}
        <p className="text-h2 font-display">{formatCents(cents, currency)}</p>
        <p className="text-muted">per week. Plan your meals to see the estimated cost.</p>
      </Card>
    );
  }

  const view = BUDGET_STATUS_VIEW[budget.status];
  const budgetText = formatCents(budget.budgetCents ?? 0, currency);

  if (budget.status === "price_unavailable") {
    return (
      <Card aria-labelledby="budget-title">
        {header}
        <div className="flex flex-col gap-3">
          <StatusPill tone={view.tone}>{view.label}</StatusPill>
          <p>
            Budget: <strong>{budgetText}</strong>. Your shopping list has no prices yet, so the
            estimated cost is unavailable.
          </p>
        </div>
      </Card>
    );
  }

  const planned = budget.plannedCents ?? 0;
  const remaining = budget.remainingCents ?? 0;
  const percent = budget.usedRatio === null ? (planned > 0 ? 100 : 0) : Math.round(budget.usedRatio * 100);
  const plannedText = formatCents(planned, currency);

  return (
    <Card aria-labelledby="budget-title">
      {header}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="budget-amounts">
            <span className="text-h3 font-display">{plannedText}</span>{" "}
            <span className="text-muted">of {budgetText} (estimate)</span>
          </p>
          <StatusPill tone={view.tone}>{view.label}</StatusPill>
        </div>
        <Progress
          value={Math.min(percent, 100)}
          max={100}
          labelledBy="budget-amounts"
          valueText={`${percent}% of weekly budget, ${view.label.toLowerCase()}`}
          tone={view.progressTone}
        />
        <p className={remaining < 0 ? "font-semibold text-danger" : "text-muted"}>
          {remaining < 0
            ? `${formatCents(-remaining, currency)} over budget`
            : `${formatCents(remaining, currency)} left this week`}
        </p>
        {budget.partial ? (
          <p className="text-small text-muted">
            Partial estimate: {budget.unpricedItemCount}{" "}
            {budget.unpricedItemCount === 1 ? "item has" : "items have"} no price yet.
          </p>
        ) : null}
        {budget.status === "over_budget" ? (
          <p className="text-small text-muted">
            You can still save and cook this plan. Swap a meal or remove items to bring it down.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
