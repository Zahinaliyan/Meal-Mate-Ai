import { afterEach, describe, expect, it, vi } from "vitest";

import { getSupabasePublicEnv, requireEnv } from "@/lib/env";

describe("requireEnv", () => {
  it("returns the value when set", () => {
    expect(requireEnv("X", "value")).toBe("value");
  });

  it("throws a clear error when missing", () => {
    expect(() => requireEnv("X", undefined)).toThrow(/Missing environment variable X/);
    expect(() => requireEnv("X", "")).toThrow(/Missing environment variable X/);
  });
});

describe("getSupabasePublicEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads the public Supabase variables", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    expect(getSupabasePublicEnv()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon",
    });
  });
});

describe("admin client", () => {
  it("cannot be imported outside a server (react-server) context", async () => {
    // `server-only` throws when loaded without the react-server condition,
    // which is what happens if a Client Component imports the admin client.
    await expect(import("@/lib/supabase/admin")).rejects.toThrow(/server/i);
  });
});
