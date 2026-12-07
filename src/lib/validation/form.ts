import { z } from "zod";

/**
 * Typed result for server actions used with React's useActionState.
 * Actions return these instead of throwing; `values` echoes back only
 * non-sensitive input (never passwords) so a form can keep what was typed.
 */
export type FieldErrors = Partial<Record<string, string[]>>;

export type ActionResult =
  | { ok: true; message?: string }
  | {
      ok: false;
      formError?: string;
      /** A link that helps resolve formError (e.g. the plan already covering these days). */
      formErrorLink?: { href: string; label: string };
      fieldErrors?: FieldErrors;
      values?: Record<string, string>;
    };

/** The initial state for useActionState: nothing submitted yet. */
export type FormState = ActionResult | null;

/**
 * Picks the named fields out of FormData. Next adds its own `$ACTION_*`
 * entries to action form data, so never use Object.fromEntries here: strict
 * schemas would reject them. Missing fields are left out (schemas report them).
 */
export function pickFormFields(formData: FormData, keys: readonly string[]) {
  const picked: Record<string, string> = {};
  for (const key of keys) {
    const value = formData.get(key);
    if (typeof value === "string") {
      picked[key] = value;
    }
  }
  return picked;
}

/** Same as pickFormFields, for multi-value fields such as checkbox groups. */
export function pickFormList(formData: FormData, key: string): string[] {
  return formData.getAll(key).filter((value): value is string => typeof value === "string");
}

export function validationFailure(
  error: z.ZodError,
  values?: Record<string, string>,
): ActionResult {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return {
    ok: false,
    formError: formErrors[0],
    fieldErrors: fieldErrors as FieldErrors,
    values,
  };
}

/** Reads single-value and multi-value fields together. */
export function pickFields(
  formData: FormData,
  fields: { single: readonly string[]; lists: readonly string[] },
) {
  const picked: Record<string, string | string[]> = pickFormFields(formData, fields.single);
  for (const key of fields.lists) {
    picked[key] = pickFormList(formData, key);
  }
  return picked;
}
