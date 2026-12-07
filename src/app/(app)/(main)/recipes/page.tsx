import { BookOpen, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { formatRecipeTimes, MEAL_TYPE_OPTIONS, mealTypeLabel, visibilityLabel } from "@/lib/recipes/labels";
import { RECIPE_VISIBILITIES, recipeListQuerySchema, type RecipeListQuery } from "@/lib/validation/recipe";
import { requireOnboardedUser } from "@/server/auth/guards";
import { listOwnRecipes, RECIPE_PAGE_SIZE } from "@/server/data/recipes";

export const metadata: Metadata = { title: "Recipes · MealMate AI" };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function pageHref(query: RecipeListQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.mealType) params.set("mealType", query.mealType);
  if (query.visibility) params.set("visibility", query.visibility);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/recipes?${search}` : "/recipes";
}

export default async function RecipesPage({ searchParams }: PageProps<"/recipes">) {
  const { user, supabase } = await requireOnboardedUser();
  const raw = await searchParams;
  const query = recipeListQuerySchema.parse({
    q: first(raw.q),
    mealType: first(raw.mealType) || undefined,
    visibility: first(raw.visibility) || undefined,
    page: first(raw.page),
  });
  const { items, total } = await listOwnRecipes(supabase, user.id, query);
  const filtered = Boolean(query.q || query.mealType || query.visibility);
  const pages = Math.max(1, Math.ceil(total / RECIPE_PAGE_SIZE));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-h1">Recipes</h1>
          <p className="text-muted">Your own recipes, ready to plan into your week.</p>
        </div>
        <ButtonLink href="/recipes/new" icon={<Plus aria-hidden="true" className="size-5" strokeWidth={1.5} />}>
          New recipe
        </ButtonLink>
      </header>

      {first(raw.deleted) === "1" ? <Alert variant="success">Recipe deleted.</Alert> : null}

      {total === 0 && !filtered ? (
        <Card>
          <EmptyState
            icon={BookOpen}
            headingLevel={2}
            title="No recipes yet"
            description="Add a recipe you like to cook. You can plan it into your week afterwards."
            action={<ButtonLink href="/recipes/new">Add your first recipe</ButtonLink>}
          />
        </Card>
      ) : (
        <>
            <form role="search" aria-label="Search your recipes" method="get" action="/recipes" className="grid gap-4 rounded-card bg-white p-4 shadow-soft sm:grid-cols-4 sm:items-end">
              <Input
                name="q"
                type="search"
                label="Search by name"
                defaultValue={query.q}
                autoComplete="off"
                className="sm:col-span-2"
              />
              <Select name="mealType" label="Meal type" defaultValue={query.mealType ?? ""}>
                <option value="">All</option>
                {MEAL_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <Select name="visibility" label="Visibility" defaultValue={query.visibility ?? ""}>
                <option value="">All</option>
                {RECIPE_VISIBILITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <div className="flex flex-wrap gap-3 sm:col-span-4">
                <Button type="submit" variant="secondary" size="sm" icon={<Search aria-hidden="true" className="size-5" strokeWidth={1.5} />}>
                  Search
                </Button>
                {filtered ? (
                  <ButtonLink href="/recipes" variant="ghost" size="sm">
                    Clear filters
                  </ButtonLink>
                ) : null}
              </div>
            </form>

          <p role="status" className="text-small text-muted">
            {total === 1 ? "1 recipe" : `${total} recipes`}
            {filtered ? " match your search" : ""}
          </p>

          {items.length === 0 ? (
            <Card>
              <EmptyState
                icon={Search}
                headingLevel={2}
                title="No recipes match"
                description="Try another name or clear the filters."
                action={<ButtonLink href="/recipes" variant="secondary">Clear filters</ButtonLink>}
              />
            </Card>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((recipe) => {
                const times = formatRecipeTimes(recipe.prep_minutes, recipe.cook_minutes);
                const mealType = mealTypeLabel(recipe.meal_type);
                return (
                  <li key={recipe.id}>
                    <Card as="article" className="flex h-full flex-col gap-2">
                      <h2 className="text-h3">
                        <Link href={`/recipes/${recipe.id}`} className="text-forest-900 hover:text-terracotta-600">
                          {recipe.title}
                        </Link>
                      </h2>
                      <p className="text-small text-muted">
                        {recipe.servings} {recipe.servings === 1 ? "serving" : "servings"}
                        {times ? ` · ${times}` : ""}
                      </p>
                      <div className="mt-auto flex flex-wrap gap-2 pt-2">
                        {mealType ? <Badge>{mealType}</Badge> : null}
                        <Badge variant="pantry">{visibilityLabel(recipe.visibility)}</Badge>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}

          {pages > 1 ? (
            <nav aria-label="Recipe pages" className="flex flex-wrap items-center gap-4">
              {query.page > 1 ? (
                <ButtonLink href={pageHref(query, query.page - 1)} variant="ghost" size="sm">
                  Previous
                </ButtonLink>
              ) : null}
              <span className="text-small text-muted">
                Page {query.page} of {pages}
              </span>
              {query.page < pages ? (
                <ButtonLink href={pageHref(query, query.page + 1)} variant="ghost" size="sm">
                  Next
                </ButtonLink>
              ) : null}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
