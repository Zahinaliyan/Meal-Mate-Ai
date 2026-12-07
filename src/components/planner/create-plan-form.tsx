"use client";

import Link from "next/link";

import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useActionForm } from "@/components/forms/use-action-form";
import { MAX_PLAN_DAYS, MIN_PLAN_DAYS } from "@/lib/planner/dates";
import { pickFormFields } from "@/lib/validation/form";
import { CREATE_PLAN_FIELDS, createPlanSchema, PLAN_LIMITS } from "@/lib/validation/meal-plan";
import { createPlanAction } from "@/server/actions/meal-plans";

const DAY_OPTIONS = Array.from({ length: MAX_PLAN_DAYS - MIN_PLAN_DAYS + 1 }, (_, i) => MIN_PLAN_DAYS + i);

/** New weekly plan: start date, 1–7 days (default 7), optional name and budget. */
export function CreatePlanForm({
  defaultStartDate,
  defaultBudget,
  currency,
}: {
  defaultStartDate: string;
  defaultBudget: string;
  currency: string | null;
}) {
  const { state, formRef, formAction, onSubmit, fieldErrors, formError, isPending } = useActionForm(
    createPlanAction,
    (formData) => createPlanSchema.safeParse(pickFormFields(formData, CREATE_PLAN_FIELDS)),
  );
  const link = state && !state.ok ? state.formErrorLink : undefined;

  return (
    <form ref={formRef} action={formAction} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {formError ? (
        <Alert variant="error">
          {formError}
          {link ? (
            <>
              {" "}
              <Link href={link.href}>{link.label}</Link>
            </>
          ) : null}
        </Alert>
      ) : null}
      <Input
        name="title"
        label="Plan name (optional)"
        hint="For example “Busy week”. Leave it empty to use the dates."
        maxLength={PLAN_LIMITS.title}
        autoComplete="off"
        errors={fieldErrors?.title}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          name="startDate"
          type="date"
          label="First day"
          defaultValue={defaultStartDate}
          required
          errors={fieldErrors?.startDate}
        />
        <Select name="days" label="Number of days" defaultValue={String(MAX_PLAN_DAYS)} errors={fieldErrors?.days}>
          {DAY_OPTIONS.map((days) => (
            <option key={days} value={days}>
              {days === 1 ? "1 day" : `${days} days`}
            </option>
          ))}
        </Select>
      </div>
      <Input
        name="weeklyBudget"
        label="Grocery budget for this plan (optional)"
        hint={currency ? `In ${currency}. Starts from your weekly budget in Settings.` : "Set a currency in Settings to track spending."}
        defaultValue={defaultBudget}
        inputMode="decimal"
        autoComplete="off"
        errors={fieldErrors?.weeklyBudget}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={isPending} loadingLabel="Creating…">
          Create plan
        </Button>
        <ButtonLink href="/planner" variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
