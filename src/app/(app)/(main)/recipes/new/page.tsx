import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { EMPTY_RECIPE, RecipeForm } from "@/components/recipes/recipe-form";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "New recipe · MealMate AI" };

export default async function NewRecipePage() {
  await requireOnboardedUser();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">New recipe</h1>
        <p className="text-muted">Add the ingredients and steps you use. You can change them later.</p>
      </header>
      <Card>
        <RecipeForm initial={EMPTY_RECIPE} cancelHref="/recipes" />
      </Card>
    </div>
  );
}
