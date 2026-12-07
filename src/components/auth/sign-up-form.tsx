"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormError, TextField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { ROUTES } from "@/lib/auth/routes";
import { PASSWORD_MAX, PASSWORD_MIN, signUpSchema } from "@/lib/validation/auth";
import { pickFormFields } from "@/lib/validation/form";
import { signUpAction } from "@/server/actions/auth";

export function SignUpForm() {
  const [state, formAction] = useActionState(signUpAction, null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    signUpSchema.safeParse(pickFormFields(formData, ["email", "password", "confirmPassword"])),
  );
  const values = state && !state.ok ? state.values : undefined;

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={values?.email}
        errors={fieldErrors?.email}
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters, with at least one letter and one digit.`}
        errors={fieldErrors?.password}
      />
      <TextField
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        errors={fieldErrors?.confirmPassword}
      />
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
      <p>
        Already have an account? <Link href={ROUTES.signIn}>Sign in</Link>
      </p>
    </form>
  );
}
