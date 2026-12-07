/*
 * Planner date rules (pure, unit-tested). Dates are calendar dates in
 * YYYY-MM-DD form and are compared as dates, never as times, so time zones
 * and daylight-saving changes cannot move a meal to another day.
 */

export const MIN_PLAN_DAYS = 1;
export const MAX_PLAN_DAYS = 7;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function toUtc(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  const date = toUtc(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** Last day of a plan that starts on `startDate` and lasts `days` days (1–7). */
export function planEndDate(startDate: string, days: number): string {
  return addDays(startDate, days - 1);
}

/** Number of days from start to end, both included. */
export function planLength(startDate: string, endDate: string): number {
  return Math.round((toUtc(endDate).getTime() - toUtc(startDate).getTime()) / 86_400_000) + 1;
}

/** Every date of a plan, in order. */
export function planDates(startDate: string, endDate: string): string[] {
  const length = planLength(startDate, endDate);
  return Array.from({ length: Math.max(length, 0) }, (_, index) => addDays(startDate, index));
}

/** A meal date is valid when start <= date <= end (both ends included). */
export function isDateInPlan(date: string, plan: { start_date: string; end_date: string }): boolean {
  return isIsoDate(date) && date >= plan.start_date && date <= plan.end_date;
}

/** True when two inclusive date ranges share at least one day. */
export function rangesOverlap(
  a: { start_date: string; end_date: string },
  b: { start_date: string; end_date: string },
): boolean {
  return a.start_date <= b.end_date && b.start_date <= a.end_date;
}

/** Short label such as "Mon 7 Dec". */
export function formatShortDate(isoDate: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    toUtc(isoDate),
  );
}

/** Range label such as "Mon 7 Dec – Sun 13 Dec". */
export function formatPlanRange(plan: { start_date: string; end_date: string }, locale = "en-GB"): string {
  if (plan.start_date === plan.end_date) return formatShortDate(plan.start_date, locale);
  return `${formatShortDate(plan.start_date, locale)} – ${formatShortDate(plan.end_date, locale)}`;
}
