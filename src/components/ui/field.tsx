import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/*
 * Shared label / hint / error wiring for Input, Select and Textarea.
 * Ids are derived from the field id: `${id}-hint` and `${id}-error`, and the
 * control lists them in aria-describedby so screen readers read both.
 */
export function hintId(id: string) {
  return `${id}-hint`;
}

export function errorId(id: string) {
  return `${id}-error`;
}

export function describedBy(id: string, opts: { hint?: boolean; error?: boolean }) {
  const ids = [opts.hint ? hintId(id) : null, opts.error ? errorId(id) : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors || errors.length === 0) return null;
  return (
    <p id={errorId(id)} className="text-small font-medium text-danger">
      <span className="sr-only">Error: </span>
      {errors.join(" ")}
    </p>
  );
}

export function FieldHint({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={hintId(id)} className="text-small text-muted">
      {children}
    </p>
  );
}

/** Label + control + hint + error, stacked. */
export function Field({
  id,
  label,
  hint,
  errors,
  children,
  className,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  errors?: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label htmlFor={id} className="font-semibold text-forest-900">
        {label}
      </label>
      <FieldHint id={id}>{hint}</FieldHint>
      {children}
      <FieldError id={id} errors={errors} />
    </div>
  );
}

/** Classes shared by text inputs, selects and textareas (Design.md §6 Input). */
export function controlClasses(hasError: boolean) {
  return cn(
    "w-full min-h-12 rounded-sm border bg-cream-100 px-4 py-3 text-body text-forest-900",
    "placeholder:text-muted",
    "disabled:cursor-not-allowed disabled:opacity-60",
    hasError ? "border-2 border-danger" : "border-sage-600 hover:border-forest-700",
  );
}
