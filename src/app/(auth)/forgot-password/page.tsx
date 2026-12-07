import type { Metadata } from "next";
import Link from "next/link";

import { EmailOnlyForm } from "@/components/auth/email-only-form";
import { FormError } from "@/components/forms/fields";
import { AUTH_LINK_INVALID } from "@/lib/auth/messages";
import { ROUTES } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Reset your password · MealMate AI" };

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/forgot-password">) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-bold">Reset your password</h1>
      {error === "link" ? <FormError message={AUTH_LINK_INVALID} /> : null}
      <p>Enter the email you signed up with. We will send you a link to choose a new password.</p>
      <EmailOnlyForm action="forgotPassword" submitLabel="Send reset link" />
      <p>
        <Link href={ROUTES.signIn}>Back to sign in</Link>
      </p>
    </>
  );
}
