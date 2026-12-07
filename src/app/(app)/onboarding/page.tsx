import { redirect } from "next/navigation";

import { firstMissingRequiredStep, onboardingStepPath } from "@/lib/profile/onboarding";
import { requireProfile } from "@/server/auth/guards";

/** /onboarding resumes at the first unanswered required question. */
export default async function OnboardingIndexPage() {
  const { profile } = await requireProfile();
  const missing = profile ? firstMissingRequiredStep(profile) : "household";
  // All required answers given: resume at the final screen.
  redirect(onboardingStepPath(missing ?? "done"));
}
