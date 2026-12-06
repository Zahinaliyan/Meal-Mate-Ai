import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "MealMate AI",
  description: "Plan a week of meals that fits your budget, preferences, and schedule.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
