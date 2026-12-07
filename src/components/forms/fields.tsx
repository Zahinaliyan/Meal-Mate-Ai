import type { InputHTMLAttributes, ReactNode } from "react";

/*
 * Minimal accessible form pieces for Wednesday's unstyled auth and onboarding
 * screens. Thursday's design system replaces the styling, not the semantics:
 * every field has a <label>, errors are tied to inputs with aria-describedby,
 * and inputs are marked aria-invalid.
 */

export function errorId(name: string) {
  return `${name}-error`;
}

export function hintId(name: string) {
  return `${name}-hint`;
}

export function describedBy(name: string, opts: { hint?: boolean; error?: boolean }) {
  const ids = [opts.hint ? hintId(name) : null, opts.error ? errorId(name) : null].filter(
    Boolean,
  );
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldError({ name, errors }: { name: string; errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return (
    <p id={errorId(name)} className="text-sm">
      <strong>Error:</strong> {errors.join(" ")}
    </p>
  );
}

type TextFieldProps = {
  name: string;
  label: string;
  errors?: string[];
  hint?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">;

export function TextField({ name, label, errors, hint, ...inputProps }: TextFieldProps) {
  const hasError = Boolean(errors && errors.length > 0);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name}>{label}</label>
      {hint ? (
        <p id={hintId(name)} className="text-sm">
          {hint}
        </p>
      ) : null}
      <input
        id={name}
        name={name}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy(name, { hint: Boolean(hint), error: hasError })}
        className="border p-2"
        {...inputProps}
      />
      <FieldError name={name} errors={errors} />
    </div>
  );
}

/** Form-level error: announced immediately by screen readers. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="border p-2">
      {message}
    </p>
  );
}

/** Form-level success or info message, announced politely. */
export function FormStatus({ message }: { message?: string }) {
  return (
    <p role="status" className={message ? "border p-2" : undefined}>
      {message ?? ""}
    </p>
  );
}
