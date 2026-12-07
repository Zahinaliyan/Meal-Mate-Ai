import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

import { controlClasses, describedBy, Field } from "./field";

type CommonProps = {
  /** The form field name; also the element id unless `id` is given. */
  name: string;
  /** Element id, when several fields share a name (e.g. repeated ingredient rows). */
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  errors?: string[];
  className?: string;
};

function aria(name: string, hint: ReactNode, errors?: string[]) {
  const hasError = Boolean(errors && errors.length > 0);
  return {
    hasError,
    "aria-invalid": hasError || undefined,
    "aria-describedby": describedBy(name, { hint: Boolean(hint), error: hasError }),
  } as const;
}

export function Input({
  name,
  id = name,
  label,
  hint,
  errors,
  className,
  ...props
}: CommonProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(id, hint, errors);
  return (
    <Field id={id} label={label} hint={hint} errors={errors} className={className}>
      <input id={id} name={name} className={controlClasses(hasError)} {...ariaProps} {...props} />
    </Field>
  );
}

export function Select({
  name,
  id = name,
  label,
  hint,
  errors,
  className,
  children,
  ...props
}: CommonProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(id, hint, errors);
  return (
    <Field id={id} label={label} hint={hint} errors={errors} className={className}>
      <select id={id} name={name} className={cn(controlClasses(hasError), "pr-8")} {...ariaProps} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function Textarea({
  name,
  id = name,
  label,
  hint,
  errors,
  className,
  ...props
}: CommonProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(id, hint, errors);
  return (
    <Field id={id} label={label} hint={hint} errors={errors} className={className}>
      <textarea id={id} name={name} className={cn(controlClasses(hasError), "min-h-24")} {...ariaProps} {...props} />
    </Field>
  );
}
