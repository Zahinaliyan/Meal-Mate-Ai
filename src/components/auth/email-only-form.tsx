"use client";

import { useActionState } from "react";

import { FormError, FormStatus, TextField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { pickFormFields } from "@/lib/validation/form";
import { forgotPasswordAction, resendVerificationAction } from "@/server/actions/auth";

const ACTIONS = {
  forgotPassword: forgotPasswordAction,
  resendVerification: resendVerificationAction,
} as const;

/** One email field: used for "forgot password" and "resend confirmation email". */
export function EmailOnlyForm({
  action,
  submitLabel,
}: {
  action: keyof typeof ACTIONS;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(ACTIONS[action], null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    forgotPasswordSchema.safeParse(pickFormFields(formData, ["email"])),
  );
  const values = state && !state.ok ? state.values : undefined;

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      <FormStatus message={state?.ok ? state.message : undefined} />
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={values?.email}
        errors={fieldErrors?.email}
      />
      <SubmitButton pendingLabel="Sending…">{submitLabel}</SubmitButton>
    </form>
  );
}
