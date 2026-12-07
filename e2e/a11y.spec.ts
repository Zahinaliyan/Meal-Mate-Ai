import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";
import { createPlanForToday, createRecipe, signedInClient } from "./local-data";

test.use({ timezoneId: "UTC" });

/** Fails on serious or critical axe violations (WCAG 2.x A/AA rules). */
async function expectNoSeriousViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary, `${label}: serious accessibility violations`).toEqual([]);
}

test("public pages have no serious accessibility violations", async ({ page }) => {
  for (const path of ["/", "/sign-in", "/sign-up", "/forgot-password"]) {
    await page.goto(path);
    await expectNoSeriousViolations(page, path);
  }
  // Error state on sign-in.
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expectNoSeriousViolations(page, "/sign-in with errors");
});

test("onboarding and dashboard have no serious accessibility violations", async ({ page, baseURL }) => {
  const { email, password } = await signUpAndVerify(page, baseURL!, "e2e-a11y");
  await expectNoSeriousViolations(page, "onboarding household");
  await page.getByRole("button", { name: "Continue" }).click(); // validation error state
  await expect(page.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
  await expectNoSeriousViolations(page, "onboarding with errors");

  await completeRequiredOnboarding(page);
  await expectNoSeriousViolations(page, "dashboard (empty)");

  const client = await signedInClient(email, password);
  await createPlanForToday(client, { weeklyBudget: 100, prices: [85, null] });
  await page.reload();
  await expect(page.getByRole("main").getByText("Near budget")).toBeVisible();
  await expectNoSeriousViolations(page, "dashboard (with data)");

  await page.goto("/settings");
  await expectNoSeriousViolations(page, "settings");
});

test("recipe and planner pages have no serious accessibility violations", async ({ page, baseURL }) => {
  const { email, password } = await signUpAndVerify(page, baseURL!, "e2e-a11y-plan");
  await completeRequiredOnboarding(page);
  const main = page.getByRole("main");

  await page.goto("/recipes");
  await expectNoSeriousViolations(page, "recipes (empty)");
  await page.goto("/recipes/new");
  await expectNoSeriousViolations(page, "new recipe");
  await main.getByRole("button", { name: "Save recipe" }).click();
  await expect(main.getByLabel("Recipe name")).toHaveAttribute("aria-invalid", "true");
  await expectNoSeriousViolations(page, "new recipe with errors");

  const client = await signedInClient(email, password);
  const recipeId = await createRecipe(client, { title: "A11y soup" });
  await page.goto("/recipes");
  await expectNoSeriousViolations(page, "recipes (list)");
  await page.goto(`/recipes/${recipeId}`);
  await expectNoSeriousViolations(page, "recipe");
  await main.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousViolations(page, "delete recipe dialog");
  await page.goto(`/recipes/${recipeId}/edit`);
  await expectNoSeriousViolations(page, "edit recipe");

  await page.goto("/planner");
  await expectNoSeriousViolations(page, "planner (empty)");
  await page.goto("/planner/new");
  await expectNoSeriousViolations(page, "new plan");
  await main.getByRole("button", { name: "Create plan" }).click();
  await expect(page).toHaveURL(/\/planner\/[0-9a-f-]{36}/);
  await expectNoSeriousViolations(page, "plan (no meals)");
  const addForm = main.getByRole("form", { name: "Add a meal" });
  await addForm.getByLabel("Recipe").selectOption({ label: "A11y soup" });
  await addForm.getByRole("button", { name: "Add to plan" }).click();
  await expect(main.getByText("Meal added.")).toBeVisible();
  await expectNoSeriousViolations(page, "plan (with a meal)");
  await main.getByRole("button", { name: "Move A11y soup", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoSeriousViolations(page, "move meal dialog");
  await page.goto("/planner");
  await expectNoSeriousViolations(page, "planner (list)");
});
