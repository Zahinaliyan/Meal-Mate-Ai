import { Leaf } from "lucide-react";
import Link from "next/link";

import { ROUTES } from "@/lib/auth/routes";

const BRAND_CLASSES =
  "inline-flex min-h-11 items-center gap-2 font-display text-h3 font-extrabold text-forest-900 no-underline";

/**
 * Logo and name. With `href={null}` it is plain text: onboarding uses that,
 * because a prefetched link to /dashboard (which redirects back to onboarding
 * until setup is done) would be reused after setup and loop between the two.
 */
export function Brand({ href = ROUTES.dashboard }: { href?: string | null }) {
  const content = (
    <>
      <Leaf aria-hidden="true" className="size-6 text-forest-700" strokeWidth={1.5} />
      MealMate AI
    </>
  );
  if (href === null) return <span className={BRAND_CLASSES}>{content}</span>;
  return (
    <Link href={href} className={BRAND_CLASSES}>
      {content}
    </Link>
  );
}
