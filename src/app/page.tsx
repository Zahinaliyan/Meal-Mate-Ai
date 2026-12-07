import Link from "next/link";

import { ROUTES } from "@/lib/auth/routes";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { deleted } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 p-6">
      {deleted === "1" ? (
        <p role="status" className="border p-2">
          Your account and data have been deleted.
        </p>
      ) : null}
      <h1 className="text-3xl font-bold">MealMate AI</h1>
      <p>Plan a week of meals that fits your budget, preferences, and schedule.</p>
      <p className="flex gap-4">
        <Link href={ROUTES.signUp}>Create an account</Link>
        <Link href={ROUTES.signIn}>Sign in</Link>
      </p>
    </main>
  );
}
