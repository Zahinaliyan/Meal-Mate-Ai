"use server";

import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/auth/routes";
import { firstMissingRequiredStep, nextStepPath, onboardingStepPath } from "@/lib/profile/onboarding";
import { pickFields, validationFailure, type ActionResult, type FormState } from "@/lib/validation/form";
import {
  SETTINGS_FIELDS,
  STEP_FIELDS,
  STEP_SCHEMAS,
  onboardingStepSchema,
  profileSettingsSchema,
  type ProfileChanges,
} from "@/lib/validation/profile";
import { SAVE_FAILED_MESSAGE, SIGNED_OUT_MESSAGE, UNVERIFIED_MESSAGE } from "@/server/actions/messages";
import { getAuthContext } from "@/server/auth/session";
import { getProfile, toProfileUpdate, updateProfile } from "@/server/data/profiles";

/*
 * Profile server actions. Each one:
 *   1. verifies the signed-in, email-verified user with getUser();
 *   2. validates input with the shared Zod schemas;
 *   3. writes only that user's own profile (the id comes from getUser(),
 *      never from the form; RLS enforces the same thing in the database);
 *   4. returns a typed ActionResult instead of throwing.
 * Profile values (allergies especially) are never logged.
 */

async function requireVerifiedUser() {
  const auth = await getAuthContext();
  if (auth.status === "signed-out") {
    return { ok: false as const, result: { ok: false, formError: SIGNED_OUT_MESSAGE } satisfies ActionResult };
  }
  if (auth.status === "unverified") {
    return { ok: false as const, result: { ok: false, formError: UNVERIFIED_MESSAGE } satisfies ActionResult };
  }
  return { ok: true as const, user: auth.user, supabase: auth.supabase };
}

/** Saves one onboarding answer, then moves to the next question. */
export async function saveOnboardingStepAction(
  step: unknown,
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const auth = await requireVerifiedUser();
  if (!auth.ok) return auth.result;

  const parsedStep = onboardingStepSchema.safeParse(step);
  if (!parsedStep.success) {
    return { ok: false, formError: "Unknown onboarding step." };
  }

  const input = pickFields(formData, STEP_FIELDS[parsedStep.data]);
  const parsed = STEP_SCHEMAS[parsedStep.data].safeParse(input);
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const saved = await updateProfile(
    auth.supabase,
    auth.user.id,
    toProfileUpdate(parsed.data as ProfileChanges),
  );
  if (!saved) {
    return { ok: false, formError: SAVE_FAILED_MESSAGE };
  }

  redirect(nextStepPath(parsedStep.data));
}

/**
 * Finishes onboarding. If a required answer is missing, sends the user back
 * to that question instead of marking onboarding complete.
 */
export async function completeOnboardingAction(): Promise<ActionResult> {
  const auth = await requireVerifiedUser();
  if (!auth.ok) return auth.result;

  const profile = await getProfile(auth.supabase, auth.user.id);
  if (!profile) {
    return { ok: false, formError: SAVE_FAILED_MESSAGE };
  }
  const missing = firstMissingRequiredStep(profile);
  if (missing) {
    redirect(`${onboardingStepPath(missing)}?missing=1`);
  }

  if (!profile.onboarding_completed_at) {
    const saved = await updateProfile(auth.supabase, auth.user.id, {
      onboarding_completed_at: new Date().toISOString(),
    });
    if (!saved) {
      return { ok: false, formError: SAVE_FAILED_MESSAGE };
    }
  }

  redirect(ROUTES.dashboard);
}

/** Saves every onboarding answer at once from the Settings page. */
export async function updateProfileSettingsAction(
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const auth = await requireVerifiedUser();
  if (!auth.ok) return auth.result;

  const parsed = profileSettingsSchema.safeParse(pickFields(formData, SETTINGS_FIELDS));
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const saved = await updateProfile(auth.supabase, auth.user.id, toProfileUpdate(parsed.data));
  if (!saved) {
    return { ok: false, formError: SAVE_FAILED_MESSAGE };
  }
  return { ok: true, message: "Your preferences are saved." };
}
