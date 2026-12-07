"use server";

import { redirect } from "next/navigation";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";
import {
  pickFormFields,
  validationFailure,
  type ActionResult,
  type FormState,
} from "@/lib/validation/form";
import {
  AUTH_MESSAGES,
  isRateLimited,
  isRecentEmailLinkSession,
  passwordErrorMessage,
  signInErrorMessage,
} from "@/server/services/auth-service";

/*
 * Auth server actions. Every action validates with the shared Zod schemas,
 * returns a typed ActionResult on failure, and redirects on success.
 * No password, token or full email is ever logged.
 *
 * Email links: the templates in supabase/templates build links from the
 * project's Site URL, so no redirect URL is taken from request headers here
 * (a spoofed Host header cannot steer a link elsewhere).
 */

export async function signUpAction(_prev: FormState, formData: FormData): Promise<ActionResult> {
  const raw = pickFormFields(formData, ["email", "password", "confirmPassword"]);
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return validationFailure(parsed.error, { email: raw.email ?? "" });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  // With email confirmation on, Supabase answers an already-registered email
  // exactly like a new one (no error, no session), so this reveals nothing.
  if (error) {
    const isPasswordProblem = error.code === "weak_password";
    return {
      ok: false,
      formError: isPasswordProblem ? undefined : passwordErrorMessage(error),
      fieldErrors: isPasswordProblem ? { password: [AUTH_MESSAGES.weakPassword] } : undefined,
      values: { email: parsed.data.email },
    };
  }

  redirect(ROUTES.verifyEmail);
}

export async function signInAction(_prev: FormState, formData: FormData): Promise<ActionResult> {
  const raw = pickFormFields(formData, ["email", "password", "next"]);
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return validationFailure(parsed.error, { email: raw.email ?? "" });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Supabase only reports "email not confirmed" after the password matched,
    // so sending the owner to the verification page leaks nothing.
    if (error.code === "email_not_confirmed") {
      redirect(ROUTES.verifyEmail);
    }
    return {
      ok: false,
      formError: signInErrorMessage(error),
      values: { email: parsed.data.email },
    };
  }

  redirect(safeRedirectPath(parsed.data.next));
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(ROUTES.home);
}

/** Always answers the same way, whether or not the email has an account. */
export async function forgotPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const raw = pickFormFields(formData, ["email"]);
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return validationFailure(parsed.error, { email: raw.email ?? "" });
  }

  const supabase = await createClient();
  // Errors are deliberately not shown: some (such as the per-email resend
  // limit) only happen for existing accounts and would reveal them.
  await supabase.auth.resetPasswordForEmail(parsed.data.email);
  return { ok: true, message: AUTH_MESSAGES.checkEmail };
}

/** Resends the sign-up confirmation email. Same generic answer for every email. */
export async function resendVerificationAction(
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const raw = pickFormFields(formData, ["email"]);
  const parsed = resendVerificationSchema.safeParse(raw);
  if (!parsed.success) {
    return validationFailure(parsed.error, { email: raw.email ?? "" });
  }

  const supabase = await createClient();
  await supabase.auth.resend({ type: "signup", email: parsed.data.email });
  return { ok: true, message: AUTH_MESSAGES.checkEmail };
}

/**
 * Sets a new password. Only allowed for a session that came from an email
 * link in the last 15 minutes (see isRecentEmailLinkSession); afterwards all
 * other sessions are signed out.
 */
export async function resetPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!user || !isRecentEmailLinkSession(claimsData?.claims?.amr)) {
    return { ok: false, formError: AUTH_MESSAGES.linkInvalid };
  }

  const raw = pickFormFields(formData, ["password", "confirmPassword"]);
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const isPasswordProblem = error.code === "weak_password" || error.code === "same_password";
    return isPasswordProblem
      ? { ok: false, fieldErrors: { password: [passwordErrorMessage(error)] } }
      : { ok: false, formError: isRateLimited(error) ? AUTH_MESSAGES.rateLimited : AUTH_MESSAGES.unexpected };
  }

  // Anyone else holding a session (for example, whoever triggered the reset)
  // is signed out. Failure here does not undo the new password.
  await supabase.auth.signOut({ scope: "others" });
  redirect(ROUTES.dashboard);
}
