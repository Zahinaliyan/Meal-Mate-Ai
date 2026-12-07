"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import type { FieldErrors, FormState } from "@/lib/validation/form";

/**
 * Runs the shared Zod schema in the browser before the server action is
 * called, for instant feedback. The server validates again regardless.
 *
 * Returns the errors to show (client errors first, then the server's), an
 * onSubmit handler, and a form ref. After a failed submit, focus moves to the
 * first invalid field so keyboard and screen-reader users land on the problem.
 */
export function useFormValidation(
  state: FormState,
  parse: (formData: FormData) => z.ZodSafeParseResult<unknown>,
) {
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

  useEffect(() => {
    if (!fieldErrors || !formRef.current) return;
    const firstInvalid = formRef.current.querySelector<HTMLElement>(
      "input[aria-invalid='true'], select[aria-invalid='true'], textarea[aria-invalid='true']",
    );
    firstInvalid?.focus();
  }, [fieldErrors]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const result = parse(new FormData(event.currentTarget));
    if (!result.success) {
      event.preventDefault();
      setClientErrors(z.flattenError(result.error).fieldErrors as FieldErrors);
    } else {
      setClientErrors(null);
    }
  }

  return { formRef, fieldErrors, onSubmit };
}
