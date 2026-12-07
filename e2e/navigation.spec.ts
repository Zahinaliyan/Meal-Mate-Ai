import { expect, test, type Page } from "@playwright/test";

import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";

async function onboardedUser(page: Page, baseURL: string) {
  await signUpAndVerify(page, baseURL, "e2e-nav");
  await completeRequiredOnboarding(page);
}

async function expectActive(page: Page, name: string) {
  const link = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true });
  await expect(link).toHaveAttribute("aria-current", "page");
}

test.describe("navigation", () => {
  test("main navigation moves between sections and marks the active one", async ({ page, baseURL, isMobile }) => {
    await onboardedUser(page, baseURL!);
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toHaveCount(1); // exactly one visible nav per viewport
    await expectActive(page, isMobile ? "Home" : "Dashboard");

    await nav.getByRole("link", { name: "Planner", exact: true }).click();
    await expect(page).toHaveURL(/\/planner$/);
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: "Plan your week" })).toBeVisible();
    await expectActive(page, "Planner");

    await nav.getByRole("link", { name: isMobile ? "List" : "Shopping list", exact: true }).click();
    await expect(page).toHaveURL(/\/shopping-list$/);
    await expectActive(page, isMobile ? "List" : "Shopping list");

    await nav.getByRole("link", { name: isMobile ? "Profile" : "Settings", exact: true }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  });

  test("skip link moves focus to the main content", async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile, "keyboard check runs on desktop");
    await onboardedUser(page, baseURL!);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("sign out works from the shell and protected pages redirect again", async ({ page, baseURL }) => {
    await onboardedUser(page, baseURL!);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/); // sign-out returns to the home page
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard$/);
  });
});

test.describe("narrow phone (360px)", () => {
  test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });

  test("bottom tab bar fits and every tab is at least 44px", async ({ page, baseURL }) => {
    await onboardedUser(page, baseURL!);
    const nav = page.getByRole("navigation", { name: "Main" });
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    }
    // No horizontal scrolling at 360px.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
