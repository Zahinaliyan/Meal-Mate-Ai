import { describe, expect, it } from "vitest";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { PROTECTED_PREFIXES, isProtectedPath, isSignedOutOnlyPath } from "@/lib/auth/routes";
import { isReadOnlyCookiesError } from "@/lib/supabase/cookie-errors";

describe("isProtectedPath", () => {
  it.each(PROTECTED_PREFIXES)("protects %s and its sub-paths", (prefix) => {
    expect(isProtectedPath(prefix)).toBe(true);
    expect(isProtectedPath(`${prefix}/anything`)).toBe(true);
  });

  it.each(["/", "/sign-in", "/sign-up", "/forgot-password", "/auth/confirm", "/recipesx", "/r/abc", "/dashboards", "/settingsx"])(
    "does not protect %s",
    (path) => expect(isProtectedPath(path)).toBe(false),
  );

  it("protects every recipe page, including /recipes and a recipe's own page (decision Q4)", () => {
    expect(isProtectedPath("/recipes")).toBe(true);
    expect(isProtectedPath("/recipes/3f0c6a8e-0000-4000-8000-000000000000/edit")).toBe(true);
  });

  it("knows the signed-out-only pages", () => {
    expect(isSignedOutOnlyPath("/sign-in")).toBe(true);
    expect(isSignedOutOnlyPath("/sign-up")).toBe(true);
    expect(isSignedOutOnlyPath("/dashboard")).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/settings", "/settings"],
    ["/planner?week=2", "/planner?week=2"],
    ["/onboarding/meals", "/onboarding/meals"],
  ])("allows in-app path %s", (input, expected) => {
    expect(safeRedirectPath(input)).toBe(expected);
  });

  it.each([
    undefined,
    null,
    42,
    "",
    "dashboard",
    "https://evil.example/dashboard",
    "//evil.example/dashboard",
    "/\\evil.example",
    "\\\\evil.example",
    "/dashboard\\..\\evil",
    "javascript:alert(1)",
    "/%0d%0aSet-Cookie:x=y",
    "/dash\nboard",
    "/",
    "/sign-in",
    "/unknown",
    `/dashboard${"a".repeat(600)}`,
  ])("rejects %s and falls back to /dashboard", (input) => {
    expect(safeRedirectPath(input)).toBe("/dashboard");
  });

  it("uses a custom fallback", () => {
    expect(safeRedirectPath("https://evil.example", "/onboarding")).toBe("/onboarding");
  });
});

describe("isReadOnlyCookiesError", () => {
  it("matches Next's read-only cookies error", () => {
    const error = new Error(
      "Cookies can only be modified in a Server Action or Route Handler. Read more: https://nextjs.org/docs",
    );
    expect(isReadOnlyCookiesError(error)).toBe(true);
  });

  it("does not match other errors", () => {
    expect(isReadOnlyCookiesError(new Error("network down"))).toBe(false);
    expect(isReadOnlyCookiesError("Cookies can only be modified")).toBe(false);
    expect(isReadOnlyCookiesError(undefined)).toBe(false);
  });
});
