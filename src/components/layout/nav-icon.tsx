import {
  CalendarDays,
  ChefHat,
  House,
  MessageCircleQuestion,
  NotebookPen,
  Settings,
  ShoppingBasket,
  Wallet,
} from "lucide-react";

import type { NavIcon as NavIconName } from "@/lib/navigation";

const ICONS = {
  home: House,
  planner: CalendarDays,
  recipes: ChefHat,
  list: ShoppingBasket,
  budget: Wallet,
  tracker: NotebookPen,
  assistant: MessageCircleQuestion,
  settings: Settings,
} as const;

export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon aria-hidden="true" className={className ?? "size-6"} strokeWidth={1.5} />;
}
