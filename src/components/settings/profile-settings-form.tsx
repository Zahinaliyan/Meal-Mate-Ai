"use client";

import { useActionState } from "react";

import { FormError, FormStatus } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { ProfileQuestion } from "@/components/onboarding/profile-questions";
import type { ProfileFormValues } from "@/lib/profile/form-values";
import { pickFields } from "@/lib/validation/form";
import { ONBOARDING_STEPS, SETTINGS_FIELDS, profileSettingsSchema } from "@/lib/validation/profile";
import { updateProfileSettingsAction } from "@/server/actions/profile";

/** Edit every onboarding answer on one page. */
export function ProfileSettingsForm({ values }: { values: ProfileFormValues }) {
  const [state, formAction] = useActionState(updateProfileSettingsAction, null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    profileSettingsSchema.safeParse(pickFields(formData, SETTINGS_FIELDS)),
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      {ONBOARDING_STEPS.map((step) => (
        <ProfileQuestion key={step} step={step} values={values} errors={fieldErrors} headingLevel={2} />
      ))}
      <FormStatus message={state?.ok ? state.message : undefined} />
      <SubmitButton pendingLabel="Saving…">Save preferences</SubmitButton>
    </form>
  );
}
