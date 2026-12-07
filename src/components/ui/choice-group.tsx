import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { describedBy, FieldError, FieldHint } from "./field";

export type ChoiceOption = { value: string; label: string; description?: string };

/**
 * Radio group (single choice) or checkbox group (multiple choice) in a
 * fieldset. Native inputs keep keyboard support: arrow keys move between
 * radios, Space toggles a checkbox. Each option row is at least 44px tall and
 * the whole row is clickable. Nothing is checked unless `selected` says so.
 */
export function ChoiceGroup({
  name,
  legend,
  hint,
  options,
  multiple,
  selected,
  errors,
  required,
  columns = 1,
}: {
  name: string;
  legend: ReactNode;
  hint?: ReactNode;
  options: readonly ChoiceOption[];
  multiple: boolean;
  selected: readonly string[];
  errors?: string[];
  required?: boolean;
  columns?: 1 | 2;
}) {
  const hasError = Boolean(errors && errors.length > 0);
  return (
    <fieldset
      // Single choice is a radiogroup, which (unlike a plain group) may carry
      // aria-required / aria-invalid. Checkbox groups state errors through
      // the described-by message and the first input's aria-invalid.
      role={multiple ? undefined : "radiogroup"}
      aria-describedby={describedBy(name, { hint: Boolean(hint), error: hasError })}
      aria-invalid={(!multiple && hasError) || undefined}
      aria-required={(required && !multiple) || undefined}
      className="flex min-w-0 flex-col gap-3"
    >
      <legend className="mb-1 w-full">{legend}</legend>
      <FieldHint id={name}>{hint}</FieldHint>
      <div className={cn("grid gap-2", columns === 2 && "sm:grid-cols-2")}>
        {options.map((option, index) => {
          const id = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={id}
              className={cn(
                "group flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border bg-white px-4 py-2",
                "transition-colors duration-150 hover:border-forest-700 hover:bg-cream-100",
                "has-[:checked]:border-2 has-[:checked]:border-forest-700 has-[:checked]:bg-sage-100",
                "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                hasError ? "border-danger" : "border-sage-600",
              )}
            >
              <input
                id={id}
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={option.value}
                defaultChecked={selected.includes(option.value)}
                // Lets focus-on-error land on the group's first input.
                aria-invalid={(hasError && index === 0) || undefined}
                className="size-5 shrink-0 accent-forest-700"
              />
              <span className="flex flex-col">
                <span>{option.label}</span>
                {option.description ? (
                  // muted is too light on the checked row's sage-100 (Design.md §3): forest-700 there.
                  <span className="text-small text-muted group-has-[:checked]:text-forest-700">{option.description}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      <FieldError id={name} errors={errors} />
    </fieldset>
  );
}
