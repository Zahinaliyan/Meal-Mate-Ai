import { execFileSync } from "node:child_process";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

/** Reads the LOCAL stack's URL and keys from `supabase status`. Refuses anything else. */
export function readLocalSupabaseEnv() {
  // On Windows `npx` is `npx.cmd`, which Node can only start through a shell (fixed arguments only).
  const output = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const env: Record<string, string> = {};
  // Windows prints CRLF line endings.
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^([A-Z_]+)="?([^"]*)"?$/);
    if (match) env[match[1]!] = match[2]!;
  }
  const url = env.API_URL;
  if (!url || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)) {
    throw new Error("Integration tests run only against the local Supabase stack.");
  }
  return { url, anonKey: env.ANON_KEY!, serviceRoleKey: env.SERVICE_ROLE_KEY! };
}

const NO_SESSION = { auth: { autoRefreshToken: false, persistSession: false } };

export function adminClient(env: ReturnType<typeof readLocalSupabaseEnv>) {
  return createClient<Database>(env.url, env.serviceRoleKey, NO_SESSION);
}

/** Creates a confirmed test user and returns a client signed in as them. */
export async function createSignedInUser(
  env: ReturnType<typeof readLocalSupabaseEnv>,
  admin: SupabaseClient<Database>,
  prefix: string,
) {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
  const password = "Integr4tion-test";
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`could not create test user: ${error?.message}`);

  const client = createClient<Database>(env.url, env.anonKey, NO_SESSION);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`could not sign in test user: ${signIn.error.message}`);
  return { id: data.user.id, email, client };
}
