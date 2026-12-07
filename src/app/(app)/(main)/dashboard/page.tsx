import type { Metadata } from "next";

import { BudgetCard } from "@/components/dashboard/budget-card";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { ShoppingCard } from "@/components/dashboard/shopping-card";
import { TodaysMealsCard } from "@/components/dashboard/todays-meals-card";
import { dateInTimeZone, formatLongDate, greetingForHour, hourInTimeZone } from "@/lib/dates/time-zone";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getRequestTimeZone } from "@/server/request/time-zone";
import { getDashboardData } from "@/server/services/dashboard-service";

export const metadata: Metadata = { title: "Dashboard · MealMate AI" };

export default async function DashboardPage() {
  const { user, supabase, profile } = await requireOnboardedUser();
  const timeZone = await getRequestTimeZone();
  const now = new Date();
  const today = dateInTimeZone(now, timeZone);

  const data = await getDashboardData({ supabase, userId: user.id, today, profile });

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-h1">{greetingForHour(hourInTimeZone(now, timeZone))}</h1>
        <p className="text-muted">
          {formatLongDate(today)}
          {data.plan?.title ? ` · ${data.plan.title}` : ""}
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <TodaysMealsCard meals={data.todaysMeals} hasPlan={data.plan !== null} />
        <BudgetCard budget={data.budget} profileBudget={data.profileBudget} currency={data.currency} />
        <ShoppingCard shopping={data.shopping} />
        <QuickActions />
      </div>
    </>
  );
}
