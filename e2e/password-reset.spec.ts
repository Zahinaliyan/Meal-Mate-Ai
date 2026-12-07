import { expect, test } from "@playwright/test";

import {
  TEST_PASSWORD,
  completeRequiredOnboarding,
  getEmailLink,
  signIn,
  signUpAndVerify,
  uniqueEmail,
} from "./helpers";

const GENERIC = "If that email can be used, we sent a message to it.";

test("forgot password gives the same answer for unknown emails", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(uniqueEmail("unknown"));
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(GENERIC);
});

test("reset password through the emailed link", async ({ page, baseURL }) => {
  test.slow();
  const { email } = await signUpAndVerify(page, baseURL!, "reset");
  await completeRequiredOnboarding(page);

  // A password sign-in cannot change the password without a fresh email link.
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, email, TEST_PASSWORD);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/reset-password");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("invalid or has expired");
  await expect(page.getByLabel("New password", { exact: true })).toHaveCount(0);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(GENERIC);

  const link = await getEmailLink(page.request, email, "Reset your MealMate AI password", baseURL!);
  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password$/);

  const newPassword = "N3w-password-e2e";
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm new password").fill("does-not-match1");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Passwords do not match.")).toBeVisible();
  await page.getByLabel("Confirm new password").fill(newPassword);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // The reset link is single-use.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto(link);
  await expect(page).toHaveURL(/\/forgot-password\?error=link$/);

  await signIn(page, email, newPassword);
  await expect(page).toHaveURL(/\/dashboard$/);
});
