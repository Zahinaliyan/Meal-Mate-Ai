import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";
import { createPlanForToday, signedInClient } from "./local-data";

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
