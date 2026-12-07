import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { RecipeForm } from "@/components/recipes/recipe-form";

import { loadOwnRecipe } from "../load-recipe";

export const metadata: Metadata = { title: "Edit recipe · MealMate AI" };

export default async function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  const recipe = await loadOwnRecipe(params);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Edit recipe</h1>
        <p className="text-muted">{recipe.title}</p>
      </header>
      <Card>
        <RecipeForm
          recipeId={recipe.id}
          cancelHref={`/recipes/${recipe.id}`}
          initial={{
            title: recipe.title,
            description: recipe.description ?? "",
            servings: String(recipe.servings),
            prepMinutes: recipe.prep_minutes === null ? "" : String(recipe.prep_minutes),
            cookMinutes: recipe.cook_minutes === null ? "" : String(recipe.cook_minutes),
            instructions: recipe.instructions.join("\n"),
            mealType: recipe.meal_type ?? "",
            visibility: recipe.visibility,
            ingredients: recipe.ingredients.map((item) => ({
              name: item.name,
              quantity: item.quantity === null ? "" : String(item.quantity),
              unit: item.unit ?? "",
            })),
          }}
        />
      </Card>
    </div>
  );
}
