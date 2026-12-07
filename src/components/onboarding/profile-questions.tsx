import { ChoiceGroup } from "@/components/forms/choice-group";
import { describedBy, FieldError, TextField } from "@/components/forms/fields";
import {
  ALLERGENS,
  COOKING_SKILLS,
  CUISINES,
  CURRENCIES,
  DIETARY_PREFERENCES,
  HOUSEHOLD_SIZES,
  MEAL_TYPES,
  OTHER_AVOID_MAX_ITEMS,
  OTHER_AVOID_MAX_LENGTH,
} from "@/lib/profile/options";
import type { ProfileFormValues } from "@/lib/profile/form-values";
import type { FieldErrors } from "@/lib/validation/form";
import type { OnboardingStep } from "@/lib/validation/profile";

export type { ProfileFormValues };

export const QUESTION_TITLES: Record<OnboardingStep, string> = {
  household: "How many people do you usually cook for?",
  meals: "Which meals should we plan for you?",
  diet: "Do you follow any of these diets?",
  allergies: "Any allergies or foods to avoid?",
  skill: "How confident are you in the kitchen?",
  budget: "What is your weekly grocery budget?",
  cuisines: "Which cuisines do you enjoy?",
};

/**
 * The fields for one profile question. Used one at a time by onboarding and
 * all together by Settings, so both always ask the same thing the same way.
 */
export function ProfileQuestion({
  step,
  values,
  errors,
  headingLevel,
}: {
  step: OnboardingStep;
  values: ProfileFormValues;
  errors?: FieldErrors;
  /** Onboarding shows the question as the page's h1; Settings uses h2. */
  headingLevel: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const title = (
    <Heading className={headingLevel === 1 ? "text-2xl font-bold" : "text-xl font-bold"}>
      {QUESTION_TITLES[step]}
    </Heading>
  );

  switch (step) {
    case "household":
      return (
        <ChoiceGroup
          name="householdSize"
          legend={title}
          options={HOUSEHOLD_SIZES}
          multiple={false}
          required
          selected={values.householdSize ? [values.householdSize] : []}
          errors={errors?.householdSize}
        />
      );
    case "meals":
      return (
        <ChoiceGroup
          name="mealTypes"
          legend={title}
          hint="Choose one or more."
          options={MEAL_TYPES}
          multiple
          selected={values.mealTypes}
          errors={errors?.mealTypes}
        />
      );
    case "diet":
      return (
        <ChoiceGroup
          name="dietaryPreferences"
          legend={title}
          hint="Choose any that apply, or none."
          options={DIETARY_PREFERENCES}
          multiple
          selected={values.dietaryPreferences}
          errors={errors?.dietaryPreferences}
        />
      );
    case "allergies":
      return (
        <div className="flex flex-col gap-4">
          <ChoiceGroup
            name="allergens"
            legend={title}
            hint="We use this to leave foods out of suggestions. It is not medical advice: always check ingredient labels."
            options={ALLERGENS}
            multiple
            selected={values.allergens}
            errors={errors?.allergens}
          />
          <TextField
            name="otherFoodsToAvoid"
            label="Other foods to avoid (optional)"
            hint={`Separate foods with commas. Up to ${OTHER_AVOID_MAX_ITEMS} foods, ${OTHER_AVOID_MAX_LENGTH} characters each.`}
            type="text"
            autoComplete="off"
            defaultValue={values.otherFoodsToAvoid}
            errors={errors?.otherFoodsToAvoid}
          />
        </div>
      );
    case "skill":
      return (
        <ChoiceGroup
          name="cookingSkill"
          legend={title}
          options={COOKING_SKILLS}
          multiple={false}
          required
          selected={values.cookingSkill ? [values.cookingSkill] : []}
          errors={errors?.cookingSkill}
        />
      );
    case "budget":
      return (
        <fieldset className="flex flex-col gap-4">
          <legend>{title}</legend>
          <p className="text-sm">Optional. Leave it empty if you do not want to track a budget.</p>
          <TextField
            name="weeklyBudget"
            label="Weekly budget"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            hint="For example 75 or 75.50. Must not be negative."
            defaultValue={values.weeklyBudget}
            errors={errors?.weeklyBudget}
          />
          <CurrencySelect value={values.currency} errors={errors?.currency} />
        </fieldset>
      );
    case "cuisines":
      return (
        <ChoiceGroup
          name="cuisines"
          legend={title}
          hint="Choose any you like, or none."
          options={CUISINES}
          multiple
          selected={values.cuisines}
          errors={errors?.cuisines}
        />
      );
  }
}

function CurrencySelect({ value, errors }: { value: string; errors?: string[] }) {
  const hasError = Boolean(errors && errors.length > 0);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="currency">Currency</label>
      <select
        id="currency"
        name="currency"
        defaultValue={value}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy("currency", { error: hasError })}
        className="border p-2"
      >
        <option value="">Choose a currency</option>
        {CURRENCIES.map((currency) => (
          <option key={currency.value} value={currency.value}>
            {currency.label}
          </option>
        ))}
      </select>
      <FieldError name="currency" errors={errors} />
    </div>
  );
}
