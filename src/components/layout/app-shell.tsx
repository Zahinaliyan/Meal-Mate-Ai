import type { ReactNode } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";

import { BottomTabBar, NavRail } from "./app-nav";
import { Brand } from "./brand";
import { SkipLink } from "./skip-link";
import { TimeZoneSync } from "./time-zone-sync";

/**
 * Signed-in app layout (Design.md §7 App screens).
 * - Mobile: top bar (brand, sign out) and a bottom tab bar.
 * - Desktop (lg+): a left navigation rail with every section and sign out.
 * Content is centred with a max width of 1120px.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream-50">
      <SkipLink />
      <TimeZoneSync />
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-sage-200 bg-cream-50 px-4 py-2 lg:hidden">
        <Brand />
        <SignOutButton />
      </header>
      <div className="mx-auto flex max-w-content gap-8 lg:px-8">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 py-6 lg:flex">
          <Brand />
          <NavRail />
          <SignOutButton className="mt-auto" />
        </aside>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-6 pb-24 sm:px-6 lg:px-0 lg:pb-12 focus:outline-none"
        >
          {children}
        </main>
      </div>
      <BottomTabBar />
    </div>
  );
}

/** Minimal layout for onboarding: brand and sign out only, so no nav escapes it. */
export function FocusedShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream-50">
      <SkipLink />
      <header className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Brand href={null} />
        <SignOutButton />
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl px-4 pt-4 pb-12 sm:px-6 focus:outline-none">
        <div className="flex flex-col gap-6 rounded-card bg-white p-6 shadow-soft sm:p-8">{children}</div>
      </main>
    </div>
  );
}
