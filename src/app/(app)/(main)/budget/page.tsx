import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Budget · MealMate AI" };

export default async function BudgetPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Budget"
      description="You will see where your weekly grocery budget goes here."
    />
  );
}
