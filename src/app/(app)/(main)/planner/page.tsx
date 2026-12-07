import { CalendarDays, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { dateInTimeZone } from "@/lib/dates/time-zone";
import { formatPlanRange } from "@/lib/planner/dates";
import { pickCurrentPlan, planDisplayName } from "@/lib/planner/plans";
import { requireOnboardedUser } from "@/server/auth/guards";
import { listOwnPlans } from "@/server/data/meal-plans";
import { getRequestTimeZone } from "@/server/request/time-zone";

export const metadata: Metadata = { title: "Meal planner · MealMate AI" };

const STATUS_LABELS: Record<string, string> = { active: "Active", draft: "Draft", completed: "Completed" };

export default async function PlannerPage({ searchParams }: PageProps<"/planner">) {
  const { user, supabase } = await requireOnboardedUser();
  const { deleted } = await searchParams;
  const today = dateInTimeZone(new Date(), await getRequestTimeZone());
  const plans = await listOwnPlans(supabase, user.id);
  const current = pickCurrentPlan(plans, today);
  const newPlanIcon = <Plus aria-hidden="true" className="size-5" strokeWidth={1.5} />;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">Plan your week</h1>
          <p className="text-muted">Plan up to seven days of meals from your own recipes.</p>
        </div>
        {plans.length > 0 ? (
          <ButtonLink href="/planner/new" icon={newPlanIcon}>
            New plan
          </ButtonLink>
        ) : null}
      </header>

      {deleted === "1" ? <Alert variant="success">Plan deleted.</Alert> : null}

      {plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            headingLevel={2}
            title="No plans yet"
            description="Create a plan for this week, then add meals from your recipes."
            action={
              <ButtonLink href="/planner/new" icon={newPlanIcon}>
                Create a plan
              </ButtonLink>
            }
          />
        </Card>
      ) : (
        <>
          {current ? (
            <Card aria-labelledby="current-plan-heading" className="flex flex-col gap-3">
              <h2 id="current-plan-heading" className="text-h3">
                {current.start_date <= today ? "This week" : "Next up"}
              </h2>
              <p className="text-h2 font-display">{planDisplayName(current)}</p>
              <p className="text-muted">{formatPlanRange(current)}</p>
              <p>
                <ButtonLink href={`/planner/${current.id}`} variant="secondary">
                  Open plan
                </ButtonLink>
              </p>
            </Card>
          ) : null}

          <section aria-labelledby="all-plans-heading" className="flex flex-col gap-4">
            <h2 id="all-plans-heading" className="text-h2">
              All plans
            </h2>
            <ul className="flex flex-col gap-3">
              {plans.map((plan) => (
                <li key={plan.id}>
                  <Card as="div" className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <Link href={`/planner/${plan.id}`} className="font-semibold text-forest-900 hover:text-terracotta-600">
                        {planDisplayName(plan)}
                      </Link>
                      {plan.title ? <span className="text-small text-muted">{formatPlanRange(plan)}</span> : null}
                    </div>
                    <Badge>{STATUS_LABELS[plan.status] ?? plan.status}</Badge>
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
