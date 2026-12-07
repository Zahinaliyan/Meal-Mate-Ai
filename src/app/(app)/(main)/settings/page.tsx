import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { ROUTES } from "@/lib/auth/routes";
import { toProfileFormValues } from "@/lib/profile/form-values";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Settings · MealMate AI" };

export default async function SettingsPage() {
  const { profile } = await requireOnboardedUser();
  return (
    <div className="mx-auto flex w-full max-w-prose flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-h1">Settings</h1>
        <p className="text-muted">Change the answers you gave when you set up MealMate AI.</p>
      </header>
      <Card>
        <ProfileSettingsForm values={toProfileFormValues(profile)} />
      </Card>
      <section
        aria-labelledby="danger-zone"
        className="flex flex-col gap-3 rounded-card border border-danger bg-white p-4 sm:p-6"
      >
        <h2 id="danger-zone" className="text-h2">
          Delete account
        </h2>
        <p>Permanently delete your account and all of your MealMate AI data.</p>
        <p>
          <ButtonLink href={ROUTES.deleteAccount} variant="ghost">
            Delete my account…
          </ButtonLink>
        </p>
      </section>
    </div>
  );
}
