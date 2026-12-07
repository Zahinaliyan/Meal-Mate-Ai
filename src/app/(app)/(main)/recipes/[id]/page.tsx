import { ArrowLeft, Pencil } from "lucide-react";
import type { Metadata } from "next";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDeleteButton } from "@/components/forms/confirm-delete-button";
import { deleteRecipeAction } from "@/server/actions/recipes";
import { formatAmount, formatRecipeTimes, mealTypeLabel, visibilityLabel } from "@/lib/recipes/labels";

import { loadOwnRecipe } from "./load-recipe";

export const metadata: Metadata = { title: "Recipe · MealMate AI" };

export default async function RecipePage({ params, searchParams }: PageProps<"/recipes/[id]">) {
  const recipe = await loadOwnRecipe(params);
  const { saved } = await searchParams;
  const times = formatRecipeTimes(recipe.prep_minutes, recipe.cook_minutes);
  const mealType = mealTypeLabel(recipe.meal_type);

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <p>
        <ButtonLink href="/recipes" variant="ghost" size="sm" icon={<ArrowLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />}>
          All recipes
        </ButtonLink>
      </p>
      {saved === "1" ? <Alert variant="success">Recipe saved.</Alert> : null}
      <header className="flex flex-col gap-3">
        <h1 className="text-h1">{recipe.title}</h1>
        <div className="flex flex-wrap gap-2">
          {recipe.source_type === "ai_generated" ? <Badge variant="ai">AI-generated</Badge> : null}
          {mealType ? <Badge>{mealType}</Badge> : null}
          <Badge variant="pantry">{visibilityLabel(recipe.visibility)}</Badge>
        </div>
        <p className="text-muted">
          {recipe.servings} {recipe.servings === 1 ? "serving" : "servings"}
          {times ? ` · ${times}` : ""}
        </p>
        {recipe.description ? <p className="max-w-prose">{recipe.description}</p> : null}
        <div className="flex flex-wrap gap-3">
          <ButtonLink
            href={`/recipes/${recipe.id}/edit`}
            variant="secondary"
            icon={<Pencil aria-hidden="true" className="size-5" strokeWidth={1.5} />}
          >
            Edit
          </ButtonLink>
          <ConfirmDeleteButton
            action={deleteRecipeAction.bind(null, recipe.id)}
            label="Delete"
            title="Delete this recipe?"
            description={`“${recipe.title}” and its ingredients will be removed. Meals already planned keep its name. This cannot be undone.`}
            confirmLabel="Delete recipe"
          />
        </div>
      </header>

      <Card aria-labelledby="ingredients-heading">
        <h2 id="ingredients-heading" className="mb-4 text-h3">
          Ingredients
        </h2>
        <ul className="flex flex-col gap-2">
          {recipe.ingredients.map((item) => {
            const amount = formatAmount(item.quantity, item.unit);
            return (
              <li key={item.id} className="flex gap-2 border-b border-sage-100 pb-2 last:border-b-0">
                {amount ? <span className="min-w-16 font-semibold">{amount}</span> : null}
                <span>{item.name}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card aria-labelledby="steps-heading">
        <h2 id="steps-heading" className="mb-4 text-h3">
          Steps
        </h2>
        <ol className="flex list-decimal flex-col gap-3 pl-6">
          {recipe.instructions.map((step, index) => (
            <li key={index} className="max-w-prose">
              {step}
            </li>
          ))}
        </ol>
      </Card>
    </article>
  );
}
