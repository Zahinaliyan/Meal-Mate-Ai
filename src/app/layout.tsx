import type { Metadata } from "next";
import { Inter, Nunito } from "next/font/google";

import "./globals.css";

// Self-hosted by next/font at build time (Design.md §3).
const nunito = Nunito({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-nunito" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "MealMate AI",
  description: "Plan a week of meals that fits your budget, preferences, and schedule.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
