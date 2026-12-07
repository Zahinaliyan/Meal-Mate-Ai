"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { FieldErrors } from "@/lib/validation/form";
import { INGREDIENT_FIELDS, RECIPE_LIMITS } from "@/lib/validation/recipe";

export type IngredientRowValue = { name: string; quantity: string; unit: string };

type Row = IngredientRowValue & { key: number };

/**
 * Editable ingredient rows. Each row is a fieldset named "Ingredient n" with
 * Name, Quantity and Unit; the inputs repeat the same names so the order of
 * rows is the order submitted. Rows left empty are ignored when saving.
 * Adding a row focuses its name; removing a row focuses the next sensible control.
 */
export function IngredientRows({
  initial,
  errors,
}: {
  initial: IngredientRowValue[];
  errors?: FieldErrors;
}) {
  // Initial rows take keys 0..n-1; rows added later continue from n.
  const [rows, setRows] = useState<Row[]>(() =>
    (initial.length > 0 ? initial : [{ name: "", quantity: "", unit: "" }]).map((value, key) => ({ ...value, key })),
  );
  const nextKey = useRef(rows.length);
  const listRef = useRef<HTMLOListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const focusAfterRender = useRef<string | null>(null);

  function focusLater(selector: string | null) {
    focusAfterRender.current = selector;
    requestAnimationFrame(() => {
      const target = focusAfterRender.current;
      focusAfterRender.current = null;
      if (target === "add") addRef.current?.focus();
      else if (target) listRef.current?.querySelector<HTMLElement>(target)?.focus();
    });
  }

  function addRow() {
    const row: Row = { name: "", quantity: "", unit: "", key: nextKey.current++ };
    setRows((current) => [...current, row]);
    focusLater(`#ingredient-${row.key}-name`);
  }

  function removeRow(index: number) {
    const remaining = rows.filter((_, i) => i !== index);
    setRows(remaining);
    const neighbour = remaining[index] ?? remaining[index - 1];
    focusLater(neighbour ? `#ingredient-${neighbour.key}-name` : "add");
  }

  const listErrors = errors?.ingredients;
  const atLimit = rows.length >= RECIPE_LIMITS.ingredientsMax;

  return (
    <fieldset className="flex min-w-0 flex-col gap-3" aria-describedby={listErrors ? "ingredients-error" : undefined}>
      <legend className="mb-1 font-semibold">Ingredients</legend>
      <p className="text-small text-muted">Add at least one. Quantity and unit are optional (for example 300 g, or 2).</p>
      <FieldError id="ingredients" errors={listErrors} />
      <ol ref={listRef} className="flex flex-col gap-3">
        {rows.map((row, index) => {
          const position = index + 1;
          const id = `ingredient-${row.key}`;
          return (
            <li key={row.key}>
              <fieldset className="flex min-w-0 flex-col gap-3 rounded-sm border border-sage-200 bg-cream-50 p-3 sm:flex-row sm:items-start">
                <legend className="sr-only">Ingredient {position}</legend>
                <span aria-hidden="true" className="text-small font-semibold text-muted sm:mt-10 sm:w-6">
                  {position}.
                </span>
                <Input
                  id={`${id}-name`}
                  name={INGREDIENT_FIELDS.name}
                  label="Name"
                  defaultValue={row.name}
                  maxLength={RECIPE_LIMITS.ingredientName}
                  autoComplete="off"
                  errors={errors?.[`ingredients.${index}.name`]}
                  className="sm:flex-1"
                />
                <div className="flex gap-3">
                  <Input
                    id={`${id}-quantity`}
                    name={INGREDIENT_FIELDS.quantity}
                    label="Quantity"
                    defaultValue={row.quantity}
                    inputMode="decimal"
                    autoComplete="off"
                    errors={errors?.[`ingredients.${index}.quantity`]}
                    className="w-28"
                  />
                  <Input
                    id={`${id}-unit`}
                    name={INGREDIENT_FIELDS.unit}
                    label="Unit"
                    defaultValue={row.unit}
                    maxLength={RECIPE_LIMITS.unit}
                    autoComplete="off"
                    errors={errors?.[`ingredients.${index}.unit`]}
                    className="w-28"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="self-start sm:mt-7"
                  onClick={() => removeRow(index)}
                  disabled={rows.length === 1}
                  aria-label={`Remove ingredient ${position}`}
                  icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={1.5} />}
                >
                  Remove
                </Button>
              </fieldset>
            </li>
          );
        })}
      </ol>
      <Button
        ref={addRef}
        variant="secondary"
        size="sm"
        className="self-start"
        onClick={addRow}
        disabled={atLimit}
        icon={<Plus aria-hidden="true" className="size-5" strokeWidth={1.5} />}
      >
        Add ingredient
      </Button>
      {atLimit ? <p className="text-small text-muted">You have reached {RECIPE_LIMITS.ingredientsMax} ingredients.</p> : null}
    </fieldset>
  );
}
