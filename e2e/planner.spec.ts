import { expect, test } from "@playwright/test";

import { addDays, formatShortDate, planEndDate } from "../src/lib/planner/dates";
import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";
import { createRecipe, signedInClient, todayUtc } from "./local-data";

// "Today" follows the browser's time zone; pin it to match the test data.
test.use({ timezoneId: "UTC" });

test("plan a week: create a plan, add, move and remove a meal", async ({ page, baseURL }) => {
  const { email, password } = await signUpAndVerify(page, baseURL!, "e2e-planner");
  await completeRequiredOnboarding(page);
  const client = await signedInClient(email, password);
  await createRecipe(client, { title: "E2E chickpea curry", servings: 3 });
  const today = todayUtc();
  const main = page.getByRole("main");

  // Empty state, then create a 7-day plan from today.
  await page.goto("/planner");
  await expect(main.getByRole("heading", { level: 2, name: "No plans yet" })).toBeVisible();
  await main.getByRole("link", { name: "Create a plan" }).click();
  await expect(main.getByLabel("First day")).toHaveValue(today);
  await main.getByLabel("Grocery budget for this plan (optional)").fill("80");
  await main.getByRole("button", { name: "Create plan" }).click();
  await expect(page).toHaveURL(/\/planner\/[0-9a-f-]{36}\?created=1$/);
  await expect(main.getByText("Plan created. Now add some meals.")).toBeVisible();
  await expect(main.getByRole("heading", { name: "No meals planned yet" })).toBeVisible();
  const planUrl = page.url().replace("?created=1", "");

  // Add a meal on the first day.
  const addForm = main.getByRole("form", { name: "Add a meal" });
  await addForm.getByLabel("Recipe").selectOption({ label: "E2E chickpea curry" });
  await addForm.getByLabel("Day", { exact: true }).fill(today);
  await addForm.getByLabel("Meal", { exact: true }).selectOption("lunch");
  await addForm.getByRole("button", { name: "Add to plan" }).click();
  await expect(main.getByText("Meal added.")).toBeVisible();
  const firstDay = main.getByRole("article", { name: new RegExp(`^${formatShortDate(today)}`) });
  await expect(firstDay.getByRole("link", { name: "E2E chickpea curry" })).toBeVisible();
  await expect(firstDay.getByText("3 servings")).toBeVisible();

  // A day outside the plan is rejected in the browser, naming the plan's range.
  const range = `Choose a day from ${formatShortDate(today)} to ${formatShortDate(planEndDate(today, 7))}.`;
  await addForm.getByLabel("Day", { exact: true }).fill(addDays(today, -1));
  await addForm.getByRole("button", { name: "Add to plan" }).click();
  await expect(main.getByText(range)).toBeVisible();
  await addForm.getByLabel("Day", { exact: true }).fill(addDays(today, 7));
  await addForm.getByRole("button", { name: "Add to plan" }).click();
  await expect(main.getByText(range)).toBeVisible();
  await expect(main.getByRole("link", { name: "E2E chickpea curry" })).toHaveCount(1);

  // Move it to the last day (no drag and drop: a dialog).
  const lastDay = addDays(today, 6);
  await firstDay.getByRole("button", { name: "Move E2E chickpea curry", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Move E2E chickpea curry" });
  await dialog.getByLabel("Day", { exact: true }).fill(addDays(today, 9));
  await dialog.getByRole("button", { name: "Move meal" }).click();
  await expect(dialog.getByText(range)).toBeVisible();
  await dialog.getByLabel("Day", { exact: true }).fill(lastDay);
  await dialog.getByLabel("Meal", { exact: true }).selectOption("dinner");
  await dialog.getByRole("button", { name: "Move meal" }).click();
  await expect(dialog).toBeHidden();
  const seventhDay = main.getByRole("article", { name: new RegExp(`^${formatShortDate(lastDay)}`) });
  await expect(seventhDay.getByRole("link", { name: "E2E chickpea curry" })).toBeVisible();
  // The badge (the closed Move dialog also lists "Dinner" as an option).
  await expect(seventhDay.getByText("Dinner", { exact: true }).first()).toBeVisible();
  await expect(firstDay.getByText("Nothing planned.")).toBeVisible();

  // Remove it.
  await seventhDay.getByRole("button", { name: "Remove E2E chickpea curry" }).click();
  await expect(main.getByRole("heading", { name: "No meals planned yet" })).toBeVisible();

  // A second active plan over the same days is refused, with a link to the first.
  await page.goto("/planner/new");
  await main.getByRole("button", { name: "Create plan" }).click();
  const alert = main.getByRole("alert").filter({ hasText: "You already have an active plan" });
  await expect(alert).toBeVisible();
  await alert.getByRole("link", { name: "Open the existing plan" }).click();
  await expect(page).toHaveURL(planUrl);

  // Delete the plan.
  await main.getByRole("button", { name: "Delete plan" }).click();
  await page.getByRole("dialog", { name: "Delete this plan?" }).getByRole("button", { name: "Delete plan" }).click();
  await expect(page).toHaveURL(/\/planner\?deleted=1$/);
  await expect(main.getByRole("heading", { name: "No plans yet" })).toBeVisible();
});

test("the server rejects a day outside the plan even when the browser's check passes", async ({ page, baseURL }) => {
  const { email, password } = await signUpAndVerify(page, baseURL!, "e2e-planner-server");
  await completeRequiredOnboarding(page);
  const client = await signedInClient(email, password);
  await createRecipe(client, { title: "E2E noodle bowl" });
  const today = todayUtc();
  const { data: plan, error } = await client
    .from("meal_plans")
    .insert({ start_date: today, end_date: addDays(today, 6), status: "active" })
    .select("id")
    .single();
  expect(error).toBeNull();

  // The page knows the plan as 7 days long...
  await page.goto(`/planner/${plan!.id}`);
  const addForm = page.getByRole("main").getByRole("form", { name: "Add a meal" });
  await addForm.getByLabel("Recipe").selectOption({ label: "E2E noodle bowl" });
  // ...then it shrinks to one day, so only the server (and database) can catch day 3.
  const shrink = await client.from("meal_plans").update({ end_date: today }).eq("id", plan!.id);
  expect(shrink.error).toBeNull();
  await addForm.getByLabel("Day", { exact: true }).fill(addDays(today, 2));
  await addForm.getByRole("button", { name: "Add to plan" }).click();
  await expect(addForm.getByText(`Choose a day from ${formatShortDate(today)} to ${formatShortDate(today)}.`)).toBeVisible();

  const { count } = await client.from("planned_meals").select("id", { count: "exact", head: true });
  expect(count).toBe(0);
});
