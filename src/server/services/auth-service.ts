import "server-only";

import type { AuthError } from "@supabase/supabase-js";

import { AUTH_LINK_INVALID } from "@/lib/auth/messages";

/**
 * Turns Supabase auth errors into safe, user-facing messages.
 *
 * Rules (Wednesday security brief):
 * - never reveal whether an email has an account (sign-in, reset, resend);
 * - never echo raw provider messages or log credentials.
 */
export const AUTH_MESSAGES = {
  invalidCredentials: "Email or password is incorrect.",
  rateLimited: "Too many attempts. Wait a few minutes and try again.",
  unexpected: "Something went wrong. Please try again.",
  weakPassword: "Choose a stronger password: at least 8 characters with letters and digits.",
  samePassword: "Choose a password you have not used for this account.",
  checkEmail:
    "If that email can be used, we sent a message to it. Check your inbox (and spam folder).",
  linkInvalid: AUTH_LINK_INVALID,
} as const;

const RATE_LIMIT_CODES = new Set(["over_request_rate_limit", "over_email_send_rate_limit"]);

export function isRateLimited(error: Pick<AuthError, "code" | "status">): boolean {
  return (error.code !== undefined && RATE_LIMIT_CODES.has(error.code)) || error.status === 429;
}

/** Message for a failed sign-in. Unknown failures read the same as wrong credentials. */
export function signInErrorMessage(error: Pick<AuthError, "code" | "status">): string {
  if (isRateLimited(error)) return AUTH_MESSAGES.rateLimited;
  return AUTH_MESSAGES.invalidCredentials;
}

/**
 * Message for a failed password change or sign-up. Only password-policy errors
 * are specific; they say nothing about whether an account exists.
 */
export function passwordErrorMessage(error: Pick<AuthError, "code" | "status">): string {
  if (error.code === "weak_password") return AUTH_MESSAGES.weakPassword;
  if (error.code === "same_password") return AUTH_MESSAGES.samePassword;
  if (isRateLimited(error)) return AUTH_MESSAGES.rateLimited;
  return AUTH_MESSAGES.unexpected;
}

/** How recently the user must have arrived through an email link to reset a password. */
export const RECOVERY_WINDOW_SECONDS = 15 * 60;

type AuthMethodClaim = { method?: unknown; timestamp?: unknown };

/**
 * True if this session was created from an email link (verifyOtp) within the
 * recovery window. Recovery sessions carry an `amr` entry with method "otp";
 * a password sign-in carries "password". This stops a merely signed-in (or
 * hijacked) session from changing the password without the inbox.
 */
export function isRecentEmailLinkSession(
  amr: unknown,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some((entry: AuthMethodClaim) => {
    return (
      entry?.method === "otp" &&
      typeof entry.timestamp === "number" &&
      nowSeconds - entry.timestamp >= 0 &&
      nowSeconds - entry.timestamp <= RECOVERY_WINDOW_SECONDS
    );
  });
}
