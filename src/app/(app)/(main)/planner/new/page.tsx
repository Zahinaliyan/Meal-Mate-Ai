import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { CreatePlanForm } from "@/components/planner/create-plan-form";
import { dateInTimeZone } from "@/lib/dates/time-zone";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getRequestTimeZone } from "@/server/request/time-zone";

export const metadata: Metadata = { title: "New plan · MealMate AI" };

export default async function NewPlanPage() {
  const { profile } = await requireOnboardedUser();
  const today = dateInTimeZone(new Date(), await getRequestTimeZone());
  return (
    <div className="mx-auto flex w-full max-w-prose flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">New plan</h1>
        <p className="text-muted">Choose the days to plan. You can have one active plan for any day.</p>
      </header>
      <Card>
        <CreatePlanForm
          defaultStartDate={today}
          defaultBudget={profile.weekly_budget === null ? "" : String(profile.weekly_budget)}
          currency={profile.currency}
        />
      </Card>
    </div>
  );
}
