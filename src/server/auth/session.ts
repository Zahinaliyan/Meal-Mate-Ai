import "server-only";

import type { User } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/server";

export type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type AuthContext =
  | { status: "signed-out" }
  | { status: "unverified"; user: User; supabase: SupabaseServerClient }
  | { status: "verified"; user: User; supabase: SupabaseServerClient };

/**
 * The authoritative user check for server code. getUser() asks the Supabase
 * Auth server, so a revoked or deleted session is caught (unlike reading the
 * cookie). Use this in every server action, layout and route that touches
 * personal data; never take a user id from the client.
 */
export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { status: "signed-out" };
  if (!user.email_confirmed_at) return { status: "unverified", user, supabase };
  return { status: "verified", user, supabase };
}
