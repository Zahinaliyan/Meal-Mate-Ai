import Link from "next/link";

import { ROUTES } from "@/lib/auth/routes";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col gap-6 p-6">
      <header>
        <Link href={ROUTES.home}>MealMate AI</Link>
      </header>
      <main className="flex flex-col gap-4">{children}</main>
    </div>
  );
}
