import { requireVerifiedUser } from "@/server/auth/guards";

/**
 * Every signed-in page. The proxy already redirects signed-out visitors; this
 * checks again on the server with getUser() (and each page does too).
 * The visible shell lives in (main)/layout.tsx and onboarding/layout.tsx.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireVerifiedUser();
  return children;
}
