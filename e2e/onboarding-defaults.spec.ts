import { expect, test } from "@playwright/test";

import { signUpAndVerify } from "./helpers";

const STEPS: { path: string; type: "radio" | "checkbox"; name: string }[] = [
  { path: "household", type: "radio", name: "householdSize" },
  { path: "meals", type: "checkbox", name: "mealTypes" },
  { path: "diet", type: "checkbox", name: "dietaryPreferences" },
  { path: "allergies", type: "checkbox", name: "allergens" },
  { path: "skill", type: "radio", name: "cookingSkill" },
  { path: "cuisines", type: "checkbox", name: "cuisines" },
];

test("onboarding starts with nothing selected and uses radios vs checkboxes", async ({
  page,
  baseURL,
}) => {
  test.slow();
  await signUpAndVerify(page, baseURL!, "defaults");

  for (const step of STEPS) {
    await page.goto(`/onboarding/${step.path}`);
    const inputs = page.locator(`input[name="${step.name}"]`);
    expect(await inputs.count()).toBeGreaterThan(1);
    // Every choice uses the right control and none is preselected.
    for (const input of await inputs.all()) {
      await expect(input).toHaveAttribute("type", step.type);
      await expect(input).not.toBeChecked();
    }
  }

  // Budget: empty amount, no currency chosen.
  await page.goto("/onboarding/budget");
  await expect(page.getByLabel("Weekly budget")).toHaveValue("");
  await expect(page.getByLabel("Currency")).toHaveValue("");

  // Single choice: picking a second radio clears the first.
  await page.goto("/onboarding/household");
  await page.getByLabel("1 person").check();
  await page.getByLabel("4 people").check();
  await expect(page.getByLabel("1 person")).not.toBeChecked();
  await expect(page.getByLabel("4 people")).toBeChecked();

  // Multi choice: several checkboxes stay checked together.
  await page.goto("/onboarding/meals");
  await page.getByLabel("Breakfast").check();
  await page.getByLabel("Lunch").check();
  await page.getByLabel("Snacks").check();
  await expect(page.getByLabel("Breakfast")).toBeChecked();
  await expect(page.getByLabel("Lunch")).toBeChecked();
  await expect(page.getByLabel("Snacks")).toBeChecked();

  // Unfinished users are kept out of app pages.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding\/household$/);
});
