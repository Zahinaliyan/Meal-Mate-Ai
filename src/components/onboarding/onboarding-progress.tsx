import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { Progress } from "@/components/ui/progress";

/** "Step n of total" in text and as a progress bar, plus the Back link. */
export function OnboardingProgress({
  current,
  total,
  backHref,
}: {
  current: number;
  total: number;
  backHref: string | null;
}) {
  const label = current > total ? "All questions answered" : `Step ${current} of ${total}`;
  return (
    <div className="flex flex-col gap-2">
      {backHref ? (
        <p>
          <Link href={backHref} className="inline-flex min-h-11 items-center gap-1 font-semibold">
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.5} />
            Back
          </Link>
        </p>
      ) : null}
      <p id="onboarding-progress-label" className="text-small font-semibold text-muted">
        {label}
      </p>
      <Progress value={Math.min(current, total)} max={total} labelledBy="onboarding-progress-label" valueText={label} />
    </div>
  );
}
