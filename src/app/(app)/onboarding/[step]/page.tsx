import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CompleteOnboardingForm } from "@/components/onboarding/complete-onboarding-form";
import { OnboardingProgress } from "@/components/onboarding/onboarding-progress";
import { OnboardingStepForm } from "@/components/onboarding/onboarding-step-form";
import { toProfileFormValues } from "@/lib/profile/form-values";
import {
  ONBOARDING_DONE,
  nextStepPath,
  previousStepPath,
  stepNumber,
} from "@/lib/profile/onboarding";
import { ONBOARDING_STEPS, onboardingStepSchema } from "@/lib/validation/profile";
import { requireProfile } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Set up MealMate AI" };

export default async function OnboardingStepPage({
  params,
  searchParams,
}: PageProps<"/onboarding/[step]">) {
  const [{ step: rawStep }, { missing }] = await Promise.all([params, searchParams]);
  const { profile } = await requireProfile();
  const total = ONBOARDING_STEPS.length;

  if (rawStep === ONBOARDING_DONE) {
    return (
      <>
        <OnboardingProgress current={total + 1} total={total} backHref={previousStepPath(ONBOARDING_DONE)} />
        <h1 className="text-2xl font-bold">You&apos;re all set</h1>
        <p>
          Thanks! We saved your answers. You can change them any time in Settings.
        </p>
        <CompleteOnboardingForm />
      </>
    );
  }

  const parsed = onboardingStepSchema.safeParse(rawStep);
  if (!parsed.success) notFound();
  const step = parsed.data;

  return (
    <>
      <OnboardingProgress current={stepNumber(step)} total={total} backHref={previousStepPath(step)} />
      <OnboardingStepForm
        key={step}
        step={step}
        values={toProfileFormValues(profile)}
        skipHref={nextStepPath(step)}
        missingMessage={missing ? "Please answer this question to finish setting up." : undefined}
      />
    </>
  );
}
