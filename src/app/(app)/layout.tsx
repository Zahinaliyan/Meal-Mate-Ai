import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { ROUTES } from "@/lib/auth/routes";
import { requireVerifiedUser } from "@/server/auth/guards";

/**
 * Shell for signed-in pages. The proxy already redirects signed-out visitors;
 * this checks again on the server with getUser() (and each page does too).
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireVerifiedUser();
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between gap-4">
        <Link href={ROUTES.dashboard}>MealMate AI</Link>
        <nav aria-label="Account" className="flex items-center gap-4">
          <Link href={ROUTES.settings}>Settings</Link>
          <SignOutButton />
        </nav>
      </header>
      <main className="flex flex-col gap-4">{children}</main>
    </div>
  );
}
