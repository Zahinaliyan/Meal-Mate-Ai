"use client";

import { useActionState } from "react";

import { FormError } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { ButtonLink } from "@/components/ui/button";
import { pickFields } from "@/lib/validation/form";
import { REQUIRED_STEPS, STEP_FIELDS, STEP_SCHEMAS, type OnboardingStep } from "@/lib/validation/profile";
import { saveOnboardingStepAction } from "@/server/actions/profile";

import { ProfileQuestion, type ProfileFormValues } from "./profile-questions";

export function OnboardingStepForm({
  step,
  values,
  skipHref,
  missingMessage,
}: {
  step: OnboardingStep;
  values: ProfileFormValues;
  skipHref: string;
  missingMessage?: string;
}) {
  const [state, formAction] = useActionState(saveOnboardingStepAction.bind(null, step), null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    STEP_SCHEMAS[step].safeParse(pickFields(formData, STEP_FIELDS[step])),
  );
  const optional = !REQUIRED_STEPS.has(step);

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : missingMessage} />
      <ProfileQuestion step={step} values={values} errors={fieldErrors} headingLevel={1} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingLabel="Saving…">Continue</SubmitButton>
        {optional ? (
          <ButtonLink href={skipHref} variant="ghost">
            Skip this question
          </ButtonLink>
        ) : null}
      </div>
    </form>
  );
}
