import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Meal planner · MealMate AI" };

export default async function PlannerPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Plan your week"
      description="You will plan a week of meals here, by hand or with AI suggestions."
    />
  );
}
