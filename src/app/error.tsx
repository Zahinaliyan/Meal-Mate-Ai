"use client";

import { ErrorState } from "@/components/layout/error-state";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-12 sm:px-6">
      <ErrorState error={error} retry={retry} />
    </main>
  );
}
