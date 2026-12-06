/**
 * Public (browser-safe) environment variables.
 *
 * NEXT_PUBLIC_* values are inlined into the client bundle at build time, so they
 * must be read with literal `process.env.NAME` access (no dynamic lookups).
 * Never add server secrets here — see src/lib/supabase/admin.ts.
 */
export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and set it.`,
    );
  }
  return value;
}

export function getSupabasePublicEnv() {
  return {
    url: requireEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    anonKey: requireEnv(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  };
}
