"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect } from "react";

import { Button, ButtonLink } from "@/components/ui/button";
import { ROUTES } from "@/lib/auth/routes";

/**
 * Plain-language error with a retry (Design.md §10). Shows no error details:
 * in production Next only forwards a digest, and that is all we log.
 */
export function ErrorState({
  error,
  retry,
  homeHref = ROUTES.home,
  homeLabel = "Go to the home page",
}: {
  error: unknown;
  retry: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;

  useEffect(() => {
    console.error("Page failed to render", digest ? { digest } : undefined);
  }, [digest]);

  return (
    <div className="flex flex-col items-start gap-4 rounded-card bg-white p-6 shadow-soft sm:p-8">
      <TriangleAlert aria-hidden="true" className="size-8 text-danger" strokeWidth={1.5} />
      <h1 className="text-h1">Something went wrong</h1>
      <p>We couldn&apos;t load this page. Your saved data is safe. Please try again.</p>
      {digest ? <p className="text-small text-muted">Reference: {digest}</p> : null}
      <div className="flex flex-wrap gap-4">
        <Button onClick={() => retry()} icon={<RefreshCw aria-hidden="true" className="size-5" strokeWidth={1.5} />}>
          Try again
        </Button>
        <ButtonLink href={homeHref} variant="ghost">
          {homeLabel}
        </ButtonLink>
      </div>
    </div>
  );
}
