/**
 * Route map for authentication. The proxy (src/proxy.ts) and the server-side
 * checks in protected layouts both use these lists.
 */

/** Signed-out users are redirected to sign-in from these paths (and their sub-paths). */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/planner",
  "/recipes/new",
  "/shopping-list",
  "/budget",
  "/tracker",
  "/assistant",
  "/settings",
  "/onboarding",
] as const;

/** Signed-in users are sent to the app from these pages. */
export const SIGNED_OUT_ONLY_PATHS = ["/sign-in", "/sign-up"] as const;

export const ROUTES = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  authConfirm: "/auth/confirm",
  dashboard: "/dashboard",
  onboarding: "/onboarding",
  settings: "/settings",
  deleteAccount: "/settings/delete-account",
} as const;

export const DEFAULT_AFTER_SIGN_IN = ROUTES.dashboard;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isSignedOutOnlyPath(pathname: string): boolean {
  return SIGNED_OUT_ONLY_PATHS.some((path) => pathname === path);
}
