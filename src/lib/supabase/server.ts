import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabasePublicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

import { isReadOnlyCookiesError } from "./cookie-errors";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Reads and writes the user's session from cookies; queries run as that user
 * under Row Level Security. Create a new client per request — never share one.
 */
export async function createClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch (error) {
          // Expected only in Server Components: src/proxy.ts already refreshed
          // the session and wrote the cookies for this request. Anything else
          // is a real failure and must surface.
          if (!isReadOnlyCookiesError(error)) {
            throw error;
          }
        }
      },
    },
  });
}
