import { Brand } from "@/components/layout/brand";
import { SkipLink } from "@/components/layout/skip-link";
import { ROUTES } from "@/lib/auth/routes";

/** Auth pages: one centered card on the cream background (Design.md §7). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="px-4 py-3 sm:px-6">
        <Brand href={ROUTES.home} />
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 justify-center px-4 pb-12 sm:px-6 sm:pt-8"
      >
        <div className="flex w-full max-w-md flex-col gap-4 self-start rounded-card bg-white p-6 shadow-soft sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
