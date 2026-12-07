import { DEFAULT_AFTER_SIGN_IN, isProtectedPath } from "./routes";

const INTERNAL_ORIGIN = "http://internal.invalid";

/**
 * Returns a safe in-app path to redirect to after sign-in, or the fallback.
 *
 * Prevents open redirects: only a relative path that resolves to this app's
 * own origin AND to a known app route is accepted. Rejects absolute URLs,
 * protocol-relative (`//evil.example`), backslash tricks (`/\evil.example`),
 * control characters, and anything outside the protected app routes.
 */
export function safeRedirectPath(value: unknown, fallback: string = DEFAULT_AFTER_SIGN_IN): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(value, INTERNAL_ORIGIN);
  } catch {
    return fallback;
  }
  if (parsed.origin !== INTERNAL_ORIGIN || !isProtectedPath(parsed.pathname)) {
    return fallback;
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
