import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Shopping list · MealMate AI" };

export default async function ShoppingListPage() {
  await requireOnboardedUser();
  return (
    <ComingSoon
      title="Shopping list"
      description="Your shopping list will be built from your meal plan here."
    />
  );
}
