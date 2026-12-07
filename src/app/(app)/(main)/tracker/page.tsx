import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Meal tracker · MealMate AI" };

export default async function TrackerPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Meal tracker"
      description="You will log what you cooked and ate here."
    />
  );
}
