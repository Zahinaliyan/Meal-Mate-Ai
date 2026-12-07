import { expect, test } from "@playwright/test";

import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";
import { createPlanForToday, setPlanBudget, signedInClient } from "./local-data";

// The dashboard's "today" follows the browser's time zone; pin it to match the test data.
test.use({ timezoneId: "UTC" });

test("a new user sees empty states, not fake data", async ({ page, baseURL }) => {
  await signUpAndVerify(page, baseURL!, "e2e-dash-empty");
  await completeRequiredOnboarding(page);

  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening)$/ })).toBeVisible();
  await expect(main.getByRole("region", { name: "Today's meals" }).getByText("No meals planned yet")).toBeVisible();
  await expect(main.getByRole("region", { name: "Weekly budget" }).getByText("No weekly budget yet")).toBeVisible();
  await expect(main.getByRole("region", { name: "Shopping list" }).getByText("No shopping list yet")).toBeVisible();
  await expect(main.getByRole("region", { name: "Quick actions" }).getByRole("link", { name: "Plan my week" })).toBeVisible();
  await expect(main.getByRole("progressbar")).toHaveCount(0);
});

test("budget summary shows on track, near and over budget for the user's plan", async ({ page, baseURL }) => {
  const { email, password } = await signUpAndVerify(page, baseURL!, "e2e-dash-budget");
  await completeRequiredOnboarding(page);

  const client = await signedInClient(email, password);
  // Planned total 80.00 (pantry items are left out of the budget).
  const planId = await createPlanForToday(client, { weeklyBudget: 200, prices: [50, 30], pantryPrices: [999] });

  const budget = page.getByRole("main").getByRole("region", { name: "Weekly budget" });

  await page.reload();
  await expect(page.getByRole("main").getByRole("region", { name: "Today's meals" }).getByText("Lentil soup")).toBeVisible();
  await expect(budget.getByText("On track")).toBeVisible(); // 40%
  await expect(budget.getByText("120.00 left this week")).toBeVisible();

  await setPlanBudget(client, planId, 100); // exactly 80% → near budget
  await page.reload();
  await expect(budget.getByText("Near budget")).toBeVisible();

  await setPlanBudget(client, planId, 79.99);
  await page.reload();
  await expect(budget.getByText("Over budget", { exact: true })).toBeVisible();
  await expect(budget.getByText("0.01 over budget")).toBeVisible();

  const shopping = page.getByRole("main").getByRole("region", { name: "Shopping list" });
  await expect(shopping.getByText("To buy")).toBeVisible();
});
