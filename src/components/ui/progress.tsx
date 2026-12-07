import { cn } from "@/lib/utils/cn";

export type ProgressTone = "brand" | "success" | "warning" | "danger";

const FILL: Record<ProgressTone, string> = {
  brand: "bg-forest-700",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

/**
 * Progress bar (role="progressbar"). Track sage-200, fill by tone. The value
 * is always also given as text by the caller (aria-valuetext or a visible
 * label), so meaning never depends on the bar's colour.
 */
export function Progress({
  value,
  max = 100,
  label,
  labelledBy,
  valueText,
  tone = "brand",
  className,
}: {
  value: number;
  max?: number;
  /** Accessible name when there is no visible label to point at. */
  label?: string;
  labelledBy?: string;
  valueText?: string;
  tone?: ProgressTone;
  className?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = (clamped / safeMax) * 100;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      className={cn("h-3 w-full overflow-hidden rounded-pill bg-sage-200", className)}
    >
      <div
        className={cn("h-full rounded-pill transition-[width] duration-250 ease-enter", FILL[tone])}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
