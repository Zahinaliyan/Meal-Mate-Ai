"use client";

import { ArrowRightLeft, X } from "lucide-react";
import { useActionState, useCallback, useEffect, useState } from "react";

import { useActionForm } from "@/components/forms/use-action-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { MEAL_TYPE_OPTIONS } from "@/lib/recipes/labels";
import { formatShortDate } from "@/lib/planner/dates";
import { pickFormFields, type ActionResult } from "@/lib/validation/form";
import { MOVE_MEAL_FIELDS, moveMealSchema } from "@/lib/validation/meal-plan";
import { moveMealAction, removeMealAction } from "@/server/actions/meal-plans";

type Plan = { id: string; start_date: string; end_date: string };
type Meal = { id: string; title: string; date: string; meal_type: string };

/**
 * Move (to another day or meal) and Remove for one planned meal. Buttons and
 * a dialog instead of drag and drop, so it works the same with touch,
 * keyboard and screen readers.
 */
export function MealActions({ plan, meal }: { plan: Plan; meal: Meal }) {
  const [moving, setMoving] = useState(false);
  const closeMove = useCallback(() => setMoving(false), []);
  const [removeState, removeAction, removing] = useActionState<ActionResult | null>(
    () => removeMealAction(plan.id, meal.id),
    null,
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMoving(true)}
          aria-label={`Move ${meal.title}`}
          icon={<ArrowRightLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />}
        >
          Move
        </Button>
        <form action={removeAction}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            loading={removing}
            aria-label={`Remove ${meal.title}`}
            icon={<X aria-hidden="true" className="size-5" strokeWidth={1.5} />}
          >
            Remove
          </Button>
        </form>
      </div>
      {removeState && !removeState.ok ? <Alert variant="error">{removeState.formError}</Alert> : null}
      <MoveMealDialog plan={plan} meal={meal} open={moving} onClose={closeMove} />
    </div>
  );
}

/** Stays mounted (opened and closed) so focus returns to the Move button on close. */
function MoveMealDialog({ plan, meal, open, onClose }: { plan: Plan; meal: Meal; open: boolean; onClose: () => void }) {
  const { state, formRef, formAction, onSubmit, fieldErrors, formError, isPending } = useActionForm(
    moveMealAction.bind(null, plan.id, meal.id),
    (formData) => moveMealSchema(plan).safeParse(pickFormFields(formData, MOVE_MEAL_FIELDS)),
  );

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  return (
    <Modal open={open} onClose={onClose} title={`Move ${meal.title}`}>
      <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError ? <Alert variant="error">{formError}</Alert> : null}
        <Input
          id={`move-${meal.id}-date`}
          name="date"
          type="date"
          label="Day"
          hint={`${formatShortDate(plan.start_date)} to ${formatShortDate(plan.end_date)}`}
          min={plan.start_date}
          max={plan.end_date}
          defaultValue={meal.date}
          required
          errors={fieldErrors?.date}
        />
        <Select
          id={`move-${meal.id}-meal-type`}
          name="mealType"
          label="Meal"
          defaultValue={meal.meal_type}
          errors={fieldErrors?.mealType}
        >
          {MEAL_TYPE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending} loadingLabel="Moving…">
            Move meal
          </Button>
        </div>
      </form>
    </Modal>
  );
}
