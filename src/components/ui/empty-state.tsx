import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** Design.md §6 EmptyState: icon, one sentence, one primary action. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  headingLevel = 3,
  className,
}: {
  icon: LucideIcon;
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className={cn("flex flex-col items-center gap-3 py-6 text-center", className)}>
      <span className="inline-flex size-12 items-center justify-center rounded-pill bg-sage-100">
        <Icon aria-hidden="true" className="size-6 text-forest-700" strokeWidth={1.5} />
      </span>
      <Heading className="text-h3">{title}</Heading>
      <p className="max-w-prose text-muted">{description}</p>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
