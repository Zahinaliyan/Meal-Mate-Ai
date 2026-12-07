import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** Design.md §6 Card: white, radius card, soft shadow, 16–24px padding. */
export function Card({
  as: Tag = "section",
  className,
  children,
  ...props
}: { as?: "section" | "div" | "article"; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-card bg-white p-4 shadow-soft sm:p-6", className)} {...props}>
      {children}
    </Tag>
  );
}

/** Card heading row: title on the left, optional action on the right. */
export function CardHeader({
  title,
  titleId,
  action,
  level = 2,
}: {
  title: ReactNode;
  titleId?: string;
  action?: ReactNode;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <Heading id={titleId} className={level === 2 ? "text-h3" : "text-body"}>
        {title}
      </Heading>
      {action}
    </div>
  );
}
