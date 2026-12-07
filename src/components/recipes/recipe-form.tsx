"use client";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useActionForm } from "@/components/forms/use-action-form";
import { IngredientRows, type IngredientRowValue } from "@/components/recipes/ingredient-rows";
import { MEAL_TYPE_OPTIONS } from "@/lib/recipes/labels";
import { RECIPE_LIMITS, RECIPE_VISIBILITIES, readRecipeForm, recipeFieldErrors, recipeFormSchema } from "@/lib/validation/recipe";
import { createRecipeAction, updateRecipeAction } from "@/server/actions/recipes";

export type RecipeFormInitial = {
  title: string;
  description: string;
  servings: string;
  prepMinutes: string;
  cookMinutes: string;
  instructions: string;
  mealType: string;
  visibility: string;
  ingredients: IngredientRowValue[];
};

export const EMPTY_RECIPE: RecipeFormInitial = {
  title: "",
  description: "",
  servings: "2",
  prepMinutes: "",
  cookMinutes: "",
  instructions: "",
  mealType: "",
  visibility: "private",
  ingredients: [],
};

/**
 * Create or edit a recipe. The same Zod schema runs here and in the server
 * action; the whole recipe and its ingredients are saved in one transaction.
 */
export function RecipeForm({
  recipeId,
  initial,
  cancelHref,
}: {
  recipeId?: string;
  initial: RecipeFormInitial;
  cancelHref: string;
}) {
  const action = recipeId ? updateRecipeAction.bind(null, recipeId) : createRecipeAction;
  const { formRef, formAction, onSubmit, fieldErrors, formError, isPending } = useActionForm(
    action,
    (formData) => recipeFormSchema.safeParse(readRecipeForm(formData)),
    recipeFieldErrors,
  );
  const hasErrors = Boolean(fieldErrors && Object.keys(fieldErrors).length > 0);

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {formError ? <Alert variant="error">{formError}</Alert> : null}
      {hasErrors && !formError ? (
        <Alert variant="error">Some details need fixing. Check the highlighted fields.</Alert>
      ) : null}

      <Input
        name="title"
        label="Recipe name"
        defaultValue={initial.title}
        maxLength={RECIPE_LIMITS.title}
        autoComplete="off"
        required
        errors={fieldErrors?.title}
      />
      <Textarea
        name="description"
        label="Description (optional)"
        defaultValue={initial.description}
        maxLength={RECIPE_LIMITS.description}
        errors={fieldErrors?.description}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          name="servings"
          label="Servings"
          defaultValue={initial.servings}
          inputMode="numeric"
          autoComplete="off"
          required
          errors={fieldErrors?.servings}
        />
        <Input
          name="prepMinutes"
          label="Prep time (minutes)"
          defaultValue={initial.prepMinutes}
          inputMode="numeric"
          autoComplete="off"
          errors={fieldErrors?.prepMinutes}
        />
        <Input
          name="cookMinutes"
          label="Cook time (minutes)"
          defaultValue={initial.cookMinutes}
          inputMode="numeric"
          autoComplete="off"
          errors={fieldErrors?.cookMinutes}
        />
      </div>

      <Select name="mealType" label="Meal type" defaultValue={initial.mealType} errors={fieldErrors?.mealType}>
        <option value="">Not set</option>
        {MEAL_TYPE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <IngredientRows initial={initial.ingredients} errors={fieldErrors} />

      <Textarea
        name="instructions"
        label="Steps"
        hint="One step per line."
        defaultValue={initial.instructions}
        rows={6}
        required
        errors={fieldErrors?.instructions}
      />

      <ChoiceGroup
        name="visibility"
        legend={<span className="font-semibold">Who can see this recipe</span>}
        options={RECIPE_VISIBILITIES}
        multiple={false}
        selected={[initial.visibility]}
        errors={fieldErrors?.visibility}
        required
      />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={isPending} loadingLabel="Saving…">
          Save recipe
        </Button>
        <ButtonLink href={cancelHref} variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
