/** First focusable element on every page: jumps past the navigation. */
export function SkipLink({ targetId = "main-content" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only rounded-pill bg-forest-900 px-4 py-3 font-semibold text-white no-underline focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:text-white"
    >
      Skip to main content
    </a>
  );
}
