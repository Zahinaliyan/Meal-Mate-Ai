import { cn } from "@/lib/utils/cn";

/**
 * Loading placeholder: cream-100 block with a subtle shimmer that is turned
 * off for reduced motion (motion-safe). Decorative: hidden from screen
 * readers; wrap loading regions in <LoadingRegion> for an announcement.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-sm bg-cream-100 motion-safe:skeleton-shimmer",
        className,
      )}
    />
  );
}

/** A busy region with a screen-reader label, for loading.tsx pages. */
export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
