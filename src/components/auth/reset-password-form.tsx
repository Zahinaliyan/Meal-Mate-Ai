"use client";

import { useActionState } from "react";

import { FormError, TextField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { PASSWORD_MAX, PASSWORD_MIN, resetPasswordSchema } from "@/lib/validation/auth";
import { pickFormFields } from "@/lib/validation/form";
import { resetPasswordAction } from "@/server/actions/auth";

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(resetPasswordAction, null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    resetPasswordSchema.safeParse(pickFormFields(formData, ["password", "confirmPassword"])),
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      <TextField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters, with at least one letter and one digit.`}
        errors={fieldErrors?.password}
      />
      <TextField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        errors={fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}
