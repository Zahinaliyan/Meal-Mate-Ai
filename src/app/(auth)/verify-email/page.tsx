import type { Metadata } from "next";
import Link from "next/link";

import { EmailOnlyForm } from "@/components/auth/email-only-form";
import { ROUTES } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Confirm your email · MealMate AI" };

export default function VerifyEmailPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Check your email</h1>
      <p>
        If the address you entered can be used, we sent a confirmation link to it. Open the link
        to confirm your email, then you can set up MealMate AI. You must confirm your email before
        you can see or save personal data.
      </p>
      <h2 className="text-xl font-bold">Didn&apos;t get it?</h2>
      <p>Check your spam folder, or send the link again.</p>
      <EmailOnlyForm action="resendVerification" submitLabel="Resend confirmation email" />
      <p>
        <Link href={ROUTES.signIn}>Back to sign in</Link>
      </p>
    </>
  );
}
