import { expect, test } from "@playwright/test";

import { TEST_PASSWORD, signIn, signUpAndVerify, uniqueEmail } from "./helpers";

test.describe.configure({ mode: "serial" });

test("sign up, verify email, onboard, sign out, sign in, delete account", async ({
  page,
  baseURL,
}) => {
  test.slow();
  const { email, password } = await signUpAndVerify(page, baseURL!, "flow");

  // --- Onboarding: one question per screen, with progress and Back ----------
  await expect(page.getByText("Step 1 of 7")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
  // Required: submitting without an answer shows an error tied to the question.
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Choose how many people you cook for.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Skip this question" })).toHaveCount(0);
  await page.getByLabel("6 or more people").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/meals$/);
  await expect(page.getByText("Step 2 of 7")).toBeVisible();
  await page.getByLabel("Breakfast").check();
  await page.getByLabel("Dinner").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/diet$/);
  // Back keeps the saved answers.
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByLabel("Breakfast")).toBeChecked();
  await expect(page.getByLabel("Dinner")).toBeChecked();
  await expect(page.getByLabel("Lunch")).not.toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Vegetarian").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/allergies$/);
  await page.getByLabel("Peanuts").check();
  await page.getByLabel("Other foods to avoid (optional)").fill("mushrooms, coriander");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/skill$/);
  await page.getByLabel(/^Intermediate/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/budget$/);
  await page.getByLabel("Weekly budget").fill("-20");
  await page.getByLabel("Currency").selectOption("EUR");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Budget cannot be negative.")).toBeVisible();
  await expect(page).toHaveURL(/\/onboarding\/budget$/);
  await page.getByLabel("Weekly budget").fill("85.50");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/cuisines$/);
  await page.getByRole("link", { name: "Skip this question" }).click();

  await expect(page).toHaveURL(/\/onboarding\/done$/);
  await page.getByRole("button", { name: "Go to my dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1, name: /^Good (morning|afternoon|evening)$/ })).toBeVisible();

  // Finished users are sent away from onboarding.
  await page.goto("/onboarding/household");
  await expect(page).toHaveURL(/\/dashboard$/);

  // --- Settings show the saved answers and can edit them ---------------------
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /^(Settings|Profile)$/ }).click();
  await expect(page.getByLabel("6 or more people")).toBeChecked();
  await expect(page.getByLabel("Vegetarian")).toBeChecked();
  await expect(page.getByLabel("Peanuts")).toBeChecked();
  await expect(page.getByLabel("Other foods to avoid (optional)")).toHaveValue(
    "mushrooms, coriander",
  );
  await expect(page.getByLabel("Weekly budget")).toHaveValue("85.5");
  await expect(page.getByLabel("Currency")).toHaveValue("EUR");
  await page.getByLabel("3 people").check();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByRole("main").getByRole("status").filter({ hasText: "Your preferences are saved." })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("3 people")).toBeChecked();

  // --- Sign out, then back in -------------------------------------------------
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard$/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Email or password is incorrect.");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // --- Delete the account -----------------------------------------------------
  await page.goto("/settings/delete-account");
  await page.getByLabel("Type DELETE to confirm").fill("delete");
  await page.getByRole("button", { name: "Permanently delete my account" }).click();
  await expect(page.getByText("Type DELETE in capital letters to confirm.")).toBeVisible();
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Permanently delete my account" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1$/);
  await expect(page.getByRole("main").getByRole("status")).toContainText("deleted");

  // The account is gone: signing in fails with the same generic message.
  await signIn(page, email, password);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Email or password is incorrect.");
});

test("sign-in does not reveal whether an email has an account", async ({ page }) => {
  await signIn(page, uniqueEmail("nobody"), TEST_PASSWORD);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Email or password is incorrect.");
});
