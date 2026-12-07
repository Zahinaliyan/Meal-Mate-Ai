import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Cooking assistant · MealMate AI" };

export default async function AssistantPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Cooking assistant"
      description="You will be able to ask for cooking help here."
    />
  );
}
