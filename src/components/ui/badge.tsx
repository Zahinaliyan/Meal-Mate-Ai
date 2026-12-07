import { CircleAlert, CircleCheck, CircleHelp, OctagonAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type BadgeVariant = "neutral" | "ai" | "pantry";

const BADGE: Record<BadgeVariant, string> = {
  neutral: "bg-sage-100 text-forest-900",
  ai: "bg-cream-100 text-forest-900 border border-sage-600",
  pantry: "bg-sage-100 text-forest-700",
};

/** Design.md §6 Badge: pill, 12px text. */
export function Badge({ variant = "neutral", children }: { variant?: BadgeVariant; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-pill px-3 py-1 text-caption font-medium", BADGE[variant])}>
      {children}
    </span>
  );
}

export type StatusTone = "success" | "warning" | "danger" | "neutral";

const TONE: Record<StatusTone, { classes: string; Icon: LucideIcon }> = {
  success: { classes: "text-success-text border-success", Icon: CircleCheck },
  warning: { classes: "text-warning-text border-warning", Icon: CircleAlert },
  danger: { classes: "text-danger border-danger", Icon: OctagonAlert },
  neutral: { classes: "text-muted border-sage-600", Icon: CircleHelp },
};

/**
 * A status shown by icon AND text AND colour (never colour alone, Design.md §2).
 * Text colours are the text-safe status tokens.
 */
export function StatusPill({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const { classes, Icon } = TONE[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border bg-white px-3 py-1 text-small font-semibold",
        classes,
      )}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
      {children}
    </span>
  );
}
