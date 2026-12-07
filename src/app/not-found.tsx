import { SearchX } from "lucide-react";
import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Page not found · MealMate AI" };

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-12 sm:px-6">
      <div className="flex flex-col items-start gap-4 rounded-card bg-white p-6 shadow-soft sm:p-8">
        <SearchX aria-hidden="true" className="size-8 text-sage-600" strokeWidth={1.5} />
        <h1 className="text-h1">Page not found</h1>
        <p>We couldn&apos;t find that page. It may have moved, or the link may be wrong.</p>
        <ButtonLink href={ROUTES.home}>Go to the home page</ButtonLink>
      </div>
    </main>
  );
}
