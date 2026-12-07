import { ROUTES } from "@/lib/auth/routes";

/**
 * App navigation. The desktop rail shows every item; the mobile bottom tab
 * bar shows the five Design.md tabs (Home, Planner, Recipes, List, Profile).
 */
export type NavIcon = "home" | "planner" | "recipes" | "list" | "budget" | "tracker" | "assistant" | "settings";

export type NavItem = {
  href: string;
  label: string;
  /** Shorter label for the mobile tab bar. */
  tabLabel?: string;
  icon: NavIcon;
  /** Paths that count as "this section" for the active state. */
  match: string;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: ROUTES.dashboard, label: "Dashboard", tabLabel: "Home", icon: "home", match: ROUTES.dashboard },
  { href: "/planner", label: "Planner", tabLabel: "Planner", icon: "planner", match: "/planner" },
  { href: "/recipes/new", label: "Recipes", tabLabel: "Recipes", icon: "recipes", match: "/recipes" },
  { href: "/shopping-list", label: "Shopping list", tabLabel: "List", icon: "list", match: "/shopping-list" },
  { href: "/budget", label: "Budget", icon: "budget", match: "/budget" },
  { href: "/tracker", label: "Meal tracker", icon: "tracker", match: "/tracker" },
  { href: "/assistant", label: "Cooking assistant", icon: "assistant", match: "/assistant" },
  { href: ROUTES.settings, label: "Settings", tabLabel: "Profile", icon: "settings", match: ROUTES.settings },
];

export const TAB_BAR_ITEMS = NAV_ITEMS.filter((item) => item.tabLabel);

export function isActivePath(pathname: string, match: string): boolean {
  return pathname === match || pathname.startsWith(`${match}/`);
}
