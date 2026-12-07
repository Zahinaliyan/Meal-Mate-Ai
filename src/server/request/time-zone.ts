import "server-only";

import { cookies } from "next/headers";

import { safeTimeZone, TIME_ZONE_COOKIE } from "@/lib/dates/time-zone";

/** The visitor's time zone from the mm_tz cookie (validated), or UTC. */
export async function getRequestTimeZone(): Promise<string> {
  const store = await cookies();
  return safeTimeZone(store.get(TIME_ZONE_COOKIE)?.value);
}
