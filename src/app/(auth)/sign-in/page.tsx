import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/sign-in-form";
import { FormError } from "@/components/forms/fields";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { DEFAULT_AFTER_SIGN_IN } from "@/lib/auth/routes";
import { AUTH_LINK_INVALID } from "@/lib/auth/messages";

export const metadata: Metadata = { title: "Sign in · MealMate AI" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next, error } = await searchParams;
  // Only a validated in-app path is carried through the form.
  const safeNext = safeRedirectPath(next, DEFAULT_AFTER_SIGN_IN);

  return (
    <>
      <h1 className="text-2xl font-bold">Sign in</h1>
      {error === "link" ? <FormError message={AUTH_LINK_INVALID} /> : null}
      <SignInForm next={safeNext === DEFAULT_AFTER_SIGN_IN ? undefined : safeNext} />
    </>
  );
}
