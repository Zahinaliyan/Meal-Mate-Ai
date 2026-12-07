import { describe, expect, it } from "vitest";

import {
  DEFAULT_TIME_ZONE,
  dateInTimeZone,
  formatLongDate,
  greetingForHour,
  hourInTimeZone,
  safeTimeZone,
} from "@/lib/dates/time-zone";
import { formatCents } from "@/lib/format/money";

describe("safeTimeZone", () => {
  it("accepts real IANA zones", () => {
    expect(safeTimeZone("Asia/Kuala_Lumpur")).toBe("Asia/Kuala_Lumpur");
    expect(safeTimeZone("America/Los_Angeles")).toBe("America/Los_Angeles");
  });

  it.each([undefined, null, "", "Not/AZone", "Europe/London; drop", "<script>", "a".repeat(65)])(
    "falls back to UTC for %j",
    (value) => {
      expect(safeTimeZone(value)).toBe(DEFAULT_TIME_ZONE);
    },
  );
});

describe("dateInTimeZone and hourInTimeZone", () => {
  // 2026-12-07 23:30 UTC is already 8 December in Kuala Lumpur (UTC+8).
  const now = new Date("2026-12-07T23:30:00Z");

  it("returns the calendar date in the zone", () => {
    expect(dateInTimeZone(now, "UTC")).toBe("2026-12-07");
    expect(dateInTimeZone(now, "Asia/Kuala_Lumpur")).toBe("2026-12-08");
    expect(dateInTimeZone(now, "America/Los_Angeles")).toBe("2026-12-07");
  });

  it("returns the hour in the zone (0–23)", () => {
    expect(hourInTimeZone(now, "UTC")).toBe(23);
    expect(hourInTimeZone(now, "Asia/Kuala_Lumpur")).toBe(7);
    expect(hourInTimeZone(new Date("2026-12-07T00:15:00Z"), "UTC")).toBe(0);
  });
});

describe("greetingForHour", () => {
  it.each([
    [4, "Good evening"],
    [5, "Good morning"],
    [11, "Good morning"],
    [12, "Good afternoon"],
    [17, "Good afternoon"],
    [18, "Good evening"],
    [0, "Good evening"],
  ] as const)("hour %i → %s", (hour, greeting) => {
    expect(greetingForHour(hour)).toBe(greeting);
  });
});

describe("formatLongDate", () => {
  it("formats an ISO date without shifting the day", () => {
    expect(formatLongDate("2026-12-07")).toBe("Monday 7 December");
  });
});

describe("formatCents", () => {
  it("formats with a currency", () => {
    expect(formatCents(12345, "USD")).toBe("$123.45");
    expect(formatCents(0, "USD")).toBe("$0.00");
  });

  it("formats a plain amount without a currency", () => {
    expect(formatCents(5000, null)).toBe("50.00");
  });
});
