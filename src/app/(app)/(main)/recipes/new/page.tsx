import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Recipes · MealMate AI" };

export default async function RecipesNewPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Recipes"
      description="You will add your own recipes here and keep them private or public."
    />
  );
}
