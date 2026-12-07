import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/auth/routes";
import { requireProfile } from "@/server/auth/guards";

/** Onboarding is for users who have not finished it; others edit in Settings. */
export default async function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  const { profile } = await requireProfile();
  if (profile?.onboarding_completed_at) redirect(ROUTES.dashboard);
  return children;
}
