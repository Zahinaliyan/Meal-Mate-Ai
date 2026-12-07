"use client";

import Link from "next/link";
import { useActionState } from "react";

import { FormError, TextField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { ROUTES } from "@/lib/auth/routes";
import { signInSchema } from "@/lib/validation/auth";
import { pickFormFields } from "@/lib/validation/form";
import { signInAction } from "@/server/actions/auth";

export function SignInForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState(signInAction, null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    signInSchema.safeParse(pickFormFields(formData, ["email", "password", "next"])),
  );
  const values = state && !state.ok ? state.values : undefined;

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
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
        autoComplete="current-password"
        required
        errors={fieldErrors?.password}
      />
      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      <p>
        <Link href={ROUTES.forgotPassword}>Forgot your password?</Link>
      </p>
      <p>
        New to MealMate AI? <Link href={ROUTES.signUp}>Create an account</Link>
      </p>
    </form>
  );
}
