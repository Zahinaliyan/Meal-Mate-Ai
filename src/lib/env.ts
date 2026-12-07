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

/** True for an absolute http(s) URL such as http://127.0.0.1:54321. */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "";
  } catch {
    return false;
  }
}

/** Like requireEnv, and also rejects a value that is not an http(s) URL. Never prints the value. */
export function requireUrlEnv(name: string, value: string | undefined): string {
  const present = requireEnv(name, value);
  if (!isHttpUrl(present)) {
    throw new Error(
      `Environment variable ${name} is not a valid http(s) URL (for example http://127.0.0.1:54321). ` +
        "Check .env.local for quotes, spaces or placeholder text " +
        "(locally: run `npm run env:local -- --force` with Supabase running).",
    );
  }
  return present;
}

export function getSupabasePublicEnv() {
  return {
    url: requireUrlEnv("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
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

/** Variables that must be absolute http(s) URLs. */
export const URL_SERVER_ENV = ["NEXT_PUBLIC_SUPABASE_URL"] as const;

/** Names of URL variables that are set but malformed (values are never returned). */
export function getInvalidUrlEnv(env: Record<string, string | undefined> = process.env): string[] {
  return URL_SERVER_ENV.filter((name) => {
    const value = env[name];
    return Boolean(value) && !isHttpUrl(value!);
  });
}

/**
 * Throws one clear error listing every missing or malformed variable by name.
 * Called at server start. Never includes values in the message.
 */
export function assertServerEnv(env: Record<string, string | undefined> = process.env): void {
  const missing = getMissingServerEnv(env);
  const invalid = getInvalidUrlEnv(env);
  const problems = [
    missing.length > 0 ? `missing environment variable(s): ${missing.join(", ")}` : null,
    invalid.length > 0 ? `not a valid http(s) URL: ${invalid.join(", ")}` : null,
  ].filter(Boolean);
  if (problems.length > 0) {
    throw new Error(
      `MealMate AI cannot start: ${problems.join("; ")}. ` +
        "Copy .env.example to .env.local and set them (locally: `npm run env:local`).",
    );
  }
}
