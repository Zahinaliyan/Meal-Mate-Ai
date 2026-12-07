"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";
import { NAV_ITEMS, TAB_BAR_ITEMS, isActivePath } from "@/lib/navigation";

import { NavIcon } from "./nav-icon";

/** Desktop (lg+) left navigation rail. The current page is marked aria-current. */
export function NavRail() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActivePath(pathname, item.match);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-pill px-4 font-medium no-underline transition-colors duration-150",
              active ? "bg-forest-700 text-white hover:text-white" : "text-forest-900 hover:bg-sage-100",
            )}
          >
            <NavIcon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile bottom tab bar (Design.md §6 BottomTabBar): 56px high, five tabs. */
export function BottomTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-sage-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid h-14 max-w-content grid-cols-5">
        {TAB_BAR_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.match);
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-0.5 text-caption font-medium no-underline",
                  active ? "text-forest-700" : "text-muted hover:text-forest-900",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-12 items-center justify-center rounded-pill",
                    active && "bg-sage-100",
                  )}
                >
                  <NavIcon name={item.icon} className="size-5" />
                </span>
                {item.tabLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
