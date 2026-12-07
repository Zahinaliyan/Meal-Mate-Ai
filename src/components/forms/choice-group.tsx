import type { Option } from "@/lib/profile/options";

import { describedBy, FieldError } from "./fields";

/**
 * A fieldset of radio buttons (single choice) or checkboxes (multiple
 * choice). Nothing is checked unless `selected` says so: no defaults.
 * Native inputs keep full keyboard support (arrow keys for radios, Space for
 * checkboxes).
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
}: {
  name: string;
  legend: React.ReactNode;
  hint?: string;
  options: readonly Option[];
  multiple: boolean;
  selected: readonly string[];
  errors?: string[];
  required?: boolean;
}) {
  const hasError = Boolean(errors && errors.length > 0);
  return (
    <fieldset
      aria-describedby={describedBy(name, { hint: Boolean(hint), error: hasError })}
      aria-invalid={hasError || undefined}
      aria-required={(required && !multiple) || undefined}
      className="flex flex-col gap-2"
    >
      <legend>{legend}</legend>
      {hint ? (
        <p id={`${name}-hint`} className="text-sm">
          {hint}
        </p>
      ) : null}
      {options.map((option, index) => {
        const id = `${name}-${option.value}`;
        return (
          <div key={option.value} className="flex items-center gap-2">
            <input
              id={id}
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={option.value}
              defaultChecked={selected.includes(option.value)}
              // Lets focus-on-error land on the group's first input.
              aria-invalid={(hasError && index === 0) || undefined}
            />
            <label htmlFor={id}>{option.label}</label>
          </div>
        );
      })}
      <FieldError name={name} errors={errors} />
    </fieldset>
  );
}
