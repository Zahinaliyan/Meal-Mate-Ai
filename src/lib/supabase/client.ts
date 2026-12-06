import { createBrowserClient } from "@supabase/ssr";

import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Supabase client for Client Components (browser). Uses the anon key only;
 * all data access is restricted by Row Level Security.
 */
export function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createBrowserClient(url, anonKey);
}
