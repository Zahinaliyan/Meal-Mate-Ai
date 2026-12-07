import type { Metadata } from "next";
import Link from "next/link";

import { ROUTES } from "@/lib/auth/routes";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Dashboard · MealMate AI" };

/** Placeholder: dashboard content arrives in a later milestone. */
export default async function DashboardPage() {
  await requireOnboardedUser();
  return (
    <>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>You are signed in and your preferences are saved.</p>
      <p>
        Meal planning is coming soon. Meanwhile, you can review your answers in{" "}
        <Link href={ROUTES.settings}>Settings</Link>.
      </p>
    </>
  );
}
