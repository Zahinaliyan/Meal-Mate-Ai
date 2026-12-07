import Link from "next/link";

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
          <Link href={backHref}>
            <span aria-hidden="true">← </span>Back
          </Link>
        </p>
      ) : null}
      <p id="onboarding-progress-label">{label}</p>
      <progress
        aria-labelledby="onboarding-progress-label"
        value={Math.min(current, total)}
        max={total}
      />
    </div>
  );
}
