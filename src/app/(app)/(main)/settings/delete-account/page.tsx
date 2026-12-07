import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { requireOnboardedUser } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Delete account · MealMate AI" };

export default async function DeleteAccountPage() {
  await requireOnboardedUser();
  return (
    <Card as="div" className="mx-auto flex w-full max-w-prose flex-col gap-4">
      <h1 className="text-h1">Delete your account</h1>
      <p>This permanently deletes your account and everything in it:</p>
      <ul className="list-disc pl-6">
        <li>your profile and preferences</li>
        <li>your recipes, meal plans and shopping lists</li>
        <li>your meal logs and pantry</li>
      </ul>
      <p>
        <strong>This cannot be undone.</strong>
      </p>
      <DeleteAccountForm />
    </Card>
  );
}
