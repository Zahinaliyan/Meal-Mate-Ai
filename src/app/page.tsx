import { Leaf } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { deleted } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-4 py-12 sm:px-6">
      {deleted === "1" ? <Alert variant="success">Your account and data have been deleted.</Alert> : null}
      <Leaf aria-hidden="true" className="size-12 text-sage-400" strokeWidth={1.5} />
      <h1 className="text-display font-extrabold">MealMate AI</h1>
      <p className="text-forest-900">Plan a week of meals that fits your budget, preferences, and schedule.</p>
      <div className="flex flex-wrap gap-4">
        <ButtonLink href={ROUTES.signUp}>Create an account</ButtonLink>
        <ButtonLink href={ROUTES.signIn} variant="ghost">
          Sign in
        </ButtonLink>
      </div>
    </main>
  );
}
