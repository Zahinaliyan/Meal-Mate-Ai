import { requireOnboardedUser } from "@/server/auth/guards";

/** App pages need a finished onboarding; otherwise the user resumes it. */
export default async function MainLayout({ children }: LayoutProps<"/">) {
  await requireOnboardedUser();
  return children;
}
