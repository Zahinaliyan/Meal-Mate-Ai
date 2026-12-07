"use client";

import { useActionState } from "react";

import { FormError, TextField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { useFormValidation } from "@/components/forms/use-form-validation";
import { ButtonLink } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";
import { DELETE_CONFIRMATION_WORD, deleteAccountSchema } from "@/lib/validation/account";
import { pickFormFields } from "@/lib/validation/form";
import { deleteAccountAction } from "@/server/actions/account";

export function DeleteAccountForm() {
  const [state, formAction] = useActionState(deleteAccountAction, null);
  const { formRef, fieldErrors, onSubmit } = useFormValidation(state, (formData) =>
    deleteAccountSchema.safeParse(pickFormFields(formData, ["confirmation"])),
  );

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={state && !state.ok ? state.formError : undefined} />
      <TextField
        name="confirmation"
        label={`Type ${DELETE_CONFIRMATION_WORD} to confirm`}
        type="text"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        errors={fieldErrors?.confirmation}
      />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingLabel="Deleting…" variant="danger">Permanently delete my account</SubmitButton>
        <ButtonLink href={ROUTES.settings} variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
