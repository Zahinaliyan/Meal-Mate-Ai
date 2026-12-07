"use client";

import { useActionState } from "react";

import { FormError } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { completeOnboardingAction } from "@/server/actions/profile";

export function CompleteOnboardingForm() {
  const [state, formAction] = useActionState(completeOnboardingAction, null);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      <SubmitButton pendingLabel="Finishing…">Go to my dashboard</SubmitButton>
    </form>
  );
}
