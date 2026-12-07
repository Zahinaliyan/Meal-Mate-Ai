/**
 * Runs once when a Next.js server instance starts.
 * Fails loudly if required environment variables are missing, instead of
 * failing later on the first request that needs Supabase.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertServerEnv } = await import("@/lib/env");
    assertServerEnv();
  }
}
