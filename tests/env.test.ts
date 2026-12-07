import { describe, expect, it } from "vitest";

import { assertServerEnv, getMissingServerEnv } from "@/lib/env";

const complete = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
};

describe("server env checks", () => {
  it("passes when everything is set", () => {
    expect(getMissingServerEnv(complete)).toEqual([]);
    expect(() => assertServerEnv(complete)).not.toThrow();
  });

  it("lists every missing variable by name in one clear error", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "http://x" };
    expect(getMissingServerEnv(env)).toEqual(["NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]);
    expect(() => assertServerEnv(env)).toThrow(
      /missing environment variable\(s\): NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY/,
    );
  });

  it("treats empty strings as missing", () => {
    expect(getMissingServerEnv({ ...complete, SUPABASE_SERVICE_ROLE_KEY: "" })).toEqual([
      "SUPABASE_SERVICE_ROLE_KEY",
    ]);
  });

  it("never includes values in the error message", () => {
    const env = { ...complete, SUPABASE_SERVICE_ROLE_KEY: "" , NEXT_PUBLIC_SUPABASE_ANON_KEY: "super-secret-value" };
    expect(() => assertServerEnv(env)).toThrow(/^(?!.*super-secret-value).*$/s);
  });
});
