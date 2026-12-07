import { describe, expect, it } from "vitest";

import { assertServerEnv, getInvalidUrlEnv, getMissingServerEnv, isHttpUrl, requireUrlEnv } from "@/lib/env";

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

  it.each(["<value of API_URL>", '"http://127.0.0.1:54321"', "127.0.0.1:54321", "ftp://example.com", "http://", "not a url"])(
    "rejects a malformed Supabase URL (%s) by naming the variable, not the value",
    (bad) => {
      const env = { ...complete, NEXT_PUBLIC_SUPABASE_URL: bad };
      expect(getInvalidUrlEnv(env)).toEqual(["NEXT_PUBLIC_SUPABASE_URL"]);
      expect(() => assertServerEnv(env)).toThrow(/not a valid http\(s\) URL: NEXT_PUBLIC_SUPABASE_URL/);
      expect(() => assertServerEnv(env)).toThrow(/^(?!.*not a url|.*value of API_URL).*$/s);
    },
  );

  it("reports a missing URL as missing, not as malformed", () => {
    const env = { ...complete, NEXT_PUBLIC_SUPABASE_URL: "" };
    expect(getInvalidUrlEnv(env)).toEqual([]);
    expect(() => assertServerEnv(env)).toThrow(/missing environment variable\(s\): NEXT_PUBLIC_SUPABASE_URL\./);
  });

  it("reports missing and malformed variables together", () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: "nope", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" };
    expect(() => assertServerEnv(env)).toThrow(
      /missing environment variable\(s\): SUPABASE_SERVICE_ROLE_KEY; not a valid http\(s\) URL: NEXT_PUBLIC_SUPABASE_URL/,
    );
  });
});

describe("isHttpUrl and requireUrlEnv", () => {
  it("accepts local and hosted Supabase URLs", () => {
    expect(isHttpUrl("http://127.0.0.1:54321")).toBe(true);
    expect(isHttpUrl("https://abc.supabase.co")).toBe(true);
  });

  it("names the variable when the URL is malformed or missing", () => {
    expect(() => requireUrlEnv("NEXT_PUBLIC_SUPABASE_URL", "bad value")).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL is not a valid http\(s\) URL/,
    );
    expect(() => requireUrlEnv("NEXT_PUBLIC_SUPABASE_URL", undefined)).toThrow(
      /Missing environment variable NEXT_PUBLIC_SUPABASE_URL/,
    );
    expect(() => requireUrlEnv("NEXT_PUBLIC_SUPABASE_URL", "bad value")).toThrow(/^(?!.*bad value).*$/s);
  });
});
