import { expect, test } from "@playwright/test";

test("home page loads and links to sign-up and sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/MealMate AI/);
  await expect(page.getByRole("heading", { level: 1, name: "MealMate AI" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});
