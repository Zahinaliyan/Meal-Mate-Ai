import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

import { controlClasses, describedBy, Field } from "./field";

type CommonProps = {
  /** Used as the element id and, unless given, its name. */
  name: string;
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
  label,
  hint,
  errors,
  className,
  ...props
}: CommonProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(name, hint, errors);
  return (
    <Field id={name} label={label} hint={hint} errors={errors} className={className}>
      <input id={name} name={name} className={controlClasses(hasError)} {...ariaProps} {...props} />
    </Field>
  );
}

export function Select({
  name,
  label,
  hint,
  errors,
  className,
  children,
  ...props
}: CommonProps & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(name, hint, errors);
  return (
    <Field id={name} label={label} hint={hint} errors={errors} className={className}>
      <select id={name} name={name} className={cn(controlClasses(hasError), "pr-8")} {...ariaProps} {...props}>
        {children}
      </select>
    </Field>
  );
}

export function Textarea({
  name,
  label,
  hint,
  errors,
  className,
  ...props
}: CommonProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">) {
  const { hasError, ...ariaProps } = aria(name, hint, errors);
  return (
    <Field id={name} label={label} hint={hint} errors={errors} className={className}>
      <textarea id={name} name={name} className={cn(controlClasses(hasError), "min-h-24")} {...ariaProps} {...props} />
    </Field>
  );
}
