import type { Metadata } from "next";
import Link from "next/link";

import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { ROUTES } from "@/lib/auth/routes";
import { toProfileFormValues } from "@/lib/profile/form-values";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Settings · MealMate AI" };

export default async function SettingsPage() {
  const { profile } = await requireOnboardedUser();
  return (
    <>
      <h1 className="text-2xl font-bold">Settings</h1>
      <p>Change the answers you gave when you set up MealMate AI.</p>
      <ProfileSettingsForm values={toProfileFormValues(profile)} />
      <section aria-labelledby="danger-zone" className="flex flex-col gap-2 border p-4">
        <h2 id="danger-zone" className="text-xl font-bold">
          Delete account
        </h2>
        <p>Permanently delete your account and all of your MealMate AI data.</p>
        <p>
          <Link href={ROUTES.deleteAccount}>Delete my account…</Link>
        </p>
      </section>
    </>
  );
}
