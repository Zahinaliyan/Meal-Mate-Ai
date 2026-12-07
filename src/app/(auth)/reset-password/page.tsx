import type { Metadata } from "next";
import Link from "next/link";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { FormError } from "@/components/forms/fields";
import { AUTH_LINK_INVALID } from "@/lib/auth/messages";
import { ROUTES } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";
import { isRecentEmailLinkSession } from "@/server/services/auth-service";

export const metadata: Metadata = { title: "Choose a new password · MealMate AI" };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data } = await supabase.auth.getClaims();
  const allowed = Boolean(user) && isRecentEmailLinkSession(data?.claims?.amr);

  return (
    <>
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {allowed ? (
        <ResetPasswordForm />
      ) : (
        <>
          <FormError message={AUTH_LINK_INVALID} />
          <p>
            <Link href={ROUTES.forgotPassword}>Request a new reset link</Link>
          </p>
        </>
      )}
    </>
  );
}
