"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import type { ActionResult, FieldErrors, FormState } from "@/lib/validation/form";

/**
 * For larger forms (recipes, planner): runs the shared Zod schema in the
 * browser, then calls the server action itself. Calling it from a transition
 * (instead of letting <form action> submit) keeps what the user typed when the
 * server returns an error: React resets a form after a <form action> submit.
 * Without JavaScript the form still posts to the same action.
 *
 * After a failed submit, focus moves to the first invalid field.
 */
export function useActionForm(
  action: (state: FormState, formData: FormData) => Promise<ActionResult>,
  parse: (formData: FormData) => z.ZodSafeParseResult<unknown>,
  toFieldErrors: (error: z.ZodError) => FieldErrors = (error) => z.flattenError(error).fieldErrors as FieldErrors,
) {
  const [state, formAction, isPending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  const [lastState, setLastState] = useState(state);

  // A new server result replaces any stale client-side errors.
  if (state !== lastState) {
    setLastState(state);
    setClientErrors(null);
  }

  const fieldErrors: FieldErrors | undefined =
    clientErrors ?? (state && !state.ok ? state.fieldErrors : undefined);
  const formError = !clientErrors && state && !state.ok ? state.formError : undefined;

  useEffect(() => {
    if (!fieldErrors || !formRef.current) return;
    const firstInvalid = formRef.current.querySelector<HTMLElement>(
      "input[aria-invalid='true'], select[aria-invalid='true'], textarea[aria-invalid='true'], fieldset[aria-invalid='true'] input",
    );
    firstInvalid?.focus();
  }, [fieldErrors]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = parse(formData);
    if (!result.success) {
      setClientErrors(toFieldErrors(result.error));
      return;
    }
    setClientErrors(null);
    startTransition(() => formAction(formData));
  }

  return { state, formRef, formAction, onSubmit, fieldErrors, formError, isPending };
}
