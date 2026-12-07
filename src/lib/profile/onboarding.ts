import { ROUTES } from "@/lib/auth/routes";
import { ONBOARDING_STEPS, type OnboardingStep } from "@/lib/validation/profile";

/** Final screen, after the seven questions. */
export const ONBOARDING_DONE = "done";

export function onboardingStepPath(step: OnboardingStep | typeof ONBOARDING_DONE) {
  return `${ROUTES.onboarding}/${step}`;
}

export function stepNumber(step: OnboardingStep): number {
  return ONBOARDING_STEPS.indexOf(step) + 1;
}

export function nextStepPath(step: OnboardingStep): string {
  const next = ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1];
  return onboardingStepPath(next ?? ONBOARDING_DONE);
}

/** Back from the first step leaves nothing to go back to: returns null. */
export function previousStepPath(step: OnboardingStep | typeof ONBOARDING_DONE): string | null {
  const index = step === ONBOARDING_DONE ? ONBOARDING_STEPS.length : ONBOARDING_STEPS.indexOf(step);
  const previous = index > 0 ? ONBOARDING_STEPS[index - 1] : undefined;
  return previous ? onboardingStepPath(previous) : null;
}

type RequiredAnswers = {
  household_size: number | null;
  meal_types: string[];
  cooking_skill: string | null;
};

/** The first required question (D2) still unanswered, or null when all are done. */
export function firstMissingRequiredStep(profile: RequiredAnswers): OnboardingStep | null {
  if (profile.household_size === null) return "household";
  if (profile.meal_types.length === 0) return "meals";
  if (profile.cooking_skill === null) return "skill";
  return null;
}
