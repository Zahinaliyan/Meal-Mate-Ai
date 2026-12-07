import { expect, test } from "@playwright/test";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/planner",
  "/planner/new",
  "/recipes",
  "/recipes/new",
  "/shopping-list",
  "/budget",
  "/tracker",
  "/assistant",
  "/settings",
  "/settings/delete-account",
  "/onboarding/household",
];

test.describe("signed-out visitors", () => {
  for (const route of PROTECTED_ROUTES) {
    test(`are redirected from ${route} to sign-in`, async ({ page }) => {
      await page.goto(route);
      const url = new URL(page.url());
      expect(url.pathname).toBe("/sign-in");
      expect(url.searchParams.get("next")).toBe(route);
      await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    });
  }

  for (const route of ["/", "/sign-in", "/sign-up", "/forgot-password"]) {
    test(`can open the public page ${route}`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      expect(new URL(page.url()).pathname).toBe(route);
    });
  }

  test("an off-site next parameter is not carried into the sign-in form", async ({ page }) => {
    await page.goto("/sign-in?next=//evil.example/steal");
    await expect(page.locator('input[name="next"]')).toHaveCount(0);
  });

  test("an invalid email link shows a generic error", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=not-a-real-token&type=email");
    await expect(page).toHaveURL(/\/sign-in\?error=link$/);
    await expect(page.getByRole("main").getByRole("alert")).toContainText("invalid or has expired");
  });
});
