"use client";

import { ErrorState } from "@/components/layout/error-state";
import { ROUTES } from "@/lib/auth/routes";

/** Rendered inside the app shell, so navigation stays available. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState error={error} retry={retry} homeHref={ROUTES.dashboard} homeLabel="Back to dashboard" />;
}
