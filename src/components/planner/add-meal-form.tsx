"use client";

import { FormStatus } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { MEAL_TYPE_OPTIONS } from "@/lib/recipes/labels";
import { formatShortDate } from "@/lib/planner/dates";
import { pickFormFields } from "@/lib/validation/form";
import { ADD_MEAL_FIELDS, addMealSchema, PLAN_LIMITS } from "@/lib/validation/meal-plan";
import { addMealAction } from "@/server/actions/meal-plans";

type Plan = { id: string; start_date: string; end_date: string };

/**
 * Add one of my recipes to a day of the plan. The date input is limited to
 * the plan's days; the same rule is checked here, in the server action and in
 * the database.
 */
export function AddMealForm({
  plan,
  recipes,
  defaultDate,
}: {
  plan: Plan;
  recipes: { id: string; title: string }[];
  defaultDate: string;
}) {
  const { state, formRef, formAction, onSubmit, fieldErrors, formError, isPending } = useActionForm(
    addMealAction.bind(null, plan.id),
    (formData) => addMealSchema(plan).safeParse(pickFormFields(formData, ADD_MEAL_FIELDS)),
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="add-meal-heading"
      className="flex flex-col gap-4"
    >
      <h2 id="add-meal-heading" className="text-h3">
        Add a meal
      </h2>
      {formError ? <Alert variant="error">{formError}</Alert> : null}
      <Select name="recipeId" label="Recipe" defaultValue="" required errors={fieldErrors?.recipeId}>
        <option value="" disabled>
          Choose a recipe
        </option>
        {recipes.map((recipe) => (
          <option key={recipe.id} value={recipe.id}>
            {recipe.title}
          </option>
        ))}
      </Select>
      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          name="date"
          type="date"
          label="Day"
          hint={`${formatShortDate(plan.start_date)} to ${formatShortDate(plan.end_date)}`}
          min={plan.start_date}
          max={plan.end_date}
          defaultValue={defaultDate}
          required
          errors={fieldErrors?.date}
        />
        <Select name="mealType" label="Meal" defaultValue="dinner" errors={fieldErrors?.mealType}>
          {MEAL_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Input
          name="servings"
          label="Servings (optional)"
          hint="Leave empty to use the recipe's."
          inputMode="numeric"
          max={PLAN_LIMITS.servingsMax}
          autoComplete="off"
          errors={fieldErrors?.servings}
        />
      </div>
      <FormStatus message={state?.ok ? state.message : undefined} />
      <div>
        <Button type="submit" loading={isPending} loadingLabel="Adding…">
          Add to plan
        </Button>
      </div>
    </form>
  );
}
