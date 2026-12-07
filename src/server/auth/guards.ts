import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { ROUTES } from "@/lib/auth/routes";
import { firstMissingRequiredStep, onboardingStepPath } from "@/lib/profile/onboarding";
import { getAuthContext } from "@/server/auth/session";
import { getProfile } from "@/server/data/profiles";

/** One getUser() call per request, shared by layouts and pages. */
export const getRequestAuth = cache(getAuthContext);

/**
 * For pages with personal data: signed out → sign-in; email not verified →
 * verify-email. Call it in each page (not only the layout): layouts are not
 * re-rendered on every navigation, so they are not a complete guard.
 */
export async function requireVerifiedUser() {
  const auth = await getRequestAuth();
  if (auth.status === "signed-out") redirect(ROUTES.signIn);
  if (auth.status === "unverified") redirect(ROUTES.verifyEmail);
  return auth;
}

const getRequestProfile = cache(async (userId: string) => {
  const auth = await getRequestAuth();
  if (auth.status === "signed-out") return null;
  return getProfile(auth.supabase, userId);
});

/** Verified user's own profile (null only if the row is missing). */
export async function requireProfile() {
  const auth = await requireVerifiedUser();
  const profile = await getRequestProfile(auth.user.id);
  return { ...auth, profile };
}

/** For app pages: the user must also have finished onboarding. */
export async function requireOnboardedUser() {
  const context = await requireProfile();
  const { profile } = context;
  if (!profile || !profile.onboarding_completed_at) {
    const missing = profile ? firstMissingRequiredStep(profile) : null;
    redirect(onboardingStepPath(missing ?? "done"));
  }
  return { ...context, profile };
}
