/**
 * Time-zone helpers (D2). The browser's zone arrives in the `mm_tz` cookie;
 * it is untrusted input, so it is validated against Intl before use and
 * falls back to UTC.
 */
export const TIME_ZONE_COOKIE = "mm_tz";
export const DEFAULT_TIME_ZONE = "UTC";

export function safeTimeZone(value: string | undefined | null): string {
  if (!value || value.length > 64 || !/^[A-Za-z0-9_+\-/]+$/.test(value)) return DEFAULT_TIME_ZONE;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** Calendar date (YYYY-MM-DD) for `now` in the given zone. */
export function dateInTimeZone(now: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function hourInTimeZone(now: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(hour) % 24;
}

export type Greeting = "Good morning" | "Good afternoon" | "Good evening";

/** 05:00–11:59 morning, 12:00–17:59 afternoon, otherwise evening. */
export function greetingForHour(hour: number): Greeting {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Long, readable date for headings, e.g. "Monday, 7 December". */
export function formatLongDate(isoDate: string, locale = "en-GB"): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y!, m! - 1, d!)),
  );
}
