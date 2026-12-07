import { CircleAlert, CircleCheck, Info, OctagonAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type AlertVariant = "info" | "success" | "warning" | "error";

const VARIANTS: Record<AlertVariant, { classes: string; Icon: LucideIcon; iconClass: string }> = {
  info: { classes: "border-sage-600 bg-sage-100", Icon: Info, iconClass: "text-forest-700" },
  success: { classes: "border-success bg-white", Icon: CircleCheck, iconClass: "text-success-text" },
  warning: { classes: "border-warning bg-white", Icon: CircleAlert, iconClass: "text-warning-text" },
  error: { classes: "border-danger bg-white", Icon: OctagonAlert, iconClass: "text-danger" },
};

/**
 * Message box. Errors use role="alert" (announced at once); everything else
 * uses role="status" (announced politely). Text stays forest-900 for contrast;
 * the icon and border carry the tone.
 */
export function Alert({
  variant = "info",
  title,
  children,
  className,
  live = true,
}: {
  variant?: AlertVariant;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** False when a surrounding element is already the live region. */
  live?: boolean;
}) {
  const { classes, Icon, iconClass } = VARIANTS[variant];
  return (
    <div
      role={live ? (variant === "error" ? "alert" : "status") : undefined}
      className={cn("flex gap-3 rounded-sm border-l-4 p-4 text-forest-900", classes, className)}
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", iconClass)} strokeWidth={1.5} />
      <div className="flex flex-col gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
    </div>
  );
}
