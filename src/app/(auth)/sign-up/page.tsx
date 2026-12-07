import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Create an account · MealMate AI" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Create an account</h1>
      <p>We will email you a link to confirm your address before you can sign in.</p>
      <SignUpForm />
    </>
  );
}
