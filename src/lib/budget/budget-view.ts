import type { StatusTone } from "@/components/ui/badge";
import type { ProgressTone } from "@/components/ui/progress";

import type { BudgetStatus } from "./budget-status";

/** How each budget status is shown: always text + icon + colour (Design.md §2). */
export const BUDGET_STATUS_VIEW: Record<
  BudgetStatus,
  { label: string; tone: StatusTone; progressTone: ProgressTone }
> = {
  on_track: { label: "On track", tone: "success", progressTone: "success" },
  near_budget: { label: "Near budget", tone: "warning", progressTone: "warning" },
  over_budget: { label: "Over budget", tone: "danger", progressTone: "danger" },
  price_unavailable: { label: "Price estimate unavailable", tone: "neutral", progressTone: "brand" },
  no_budget: { label: "No budget set", tone: "neutral", progressTone: "brand" },
};
