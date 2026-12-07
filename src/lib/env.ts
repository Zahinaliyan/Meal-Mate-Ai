/**
 * Environment variables.
 *
 * NEXT_PUBLIC_* values are inlined into the client bundle at build time, so they
 * must be read with literal `process.env.NAME` access (no dynamic lookups).
 * Never read server secrets here except by name in `getMissingServerEnv`
 * (it reports only which names are missing, never values).
 */
export function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and set it ` +
        "(locally: run `npm run env:local` with Supabase running).",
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

/** Variables the server needs to run. ANTHROPIC_API_KEY is not required yet (no AI code). */
export const REQUIRED_SERVER_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

export function getMissingServerEnv(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return REQUIRED_SERVER_ENV.filter((name) => !env[name]);
}

/** Throws one clear error listing every missing variable. Called at server start. */
export function assertServerEnv(env: Record<string, string | undefined> = process.env): void {
  const missing = getMissingServerEnv(env);
  if (missing.length > 0) {
    throw new Error(
      `MealMate AI cannot start: missing environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env.local and set them (locally: `npm run env:local`).",
    );
  }
}
