import { expect, test } from "@playwright/test";

test("home page loads and confirms the app is running", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/MealMate AI/);
  await expect(page.getByRole("heading", { level: 1, name: "MealMate AI" })).toBeVisible();
  await expect(page.getByText("The app is running.")).toBeVisible();
});
