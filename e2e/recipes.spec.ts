import { expect, test } from "@playwright/test";

import { completeRequiredOnboarding, signUpAndVerify } from "./helpers";

test("create, edit, search and delete a recipe", async ({ page, baseURL }) => {
  await signUpAndVerify(page, baseURL!, "e2e-recipes");
  await completeRequiredOnboarding(page);
  const main = page.getByRole("main");

  // Empty state.
  await page.goto("/recipes");
  await expect(main.getByRole("heading", { level: 2, name: "No recipes yet" })).toBeVisible();
  await main.getByRole("link", { name: "Add your first recipe" }).click();
  await expect(page).toHaveURL(/\/recipes\/new$/);

  // Validation: nothing filled in. Focus moves to the first invalid field.
  await main.getByRole("button", { name: "Save recipe" }).click();
  await expect(main.getByText("Enter a recipe name.")).toBeVisible();
  await expect(main.getByText("Add at least one ingredient.")).toBeVisible();
  await expect(main.getByText("Add at least one step.")).toBeVisible();
  await expect(main.getByLabel("Recipe name")).toBeFocused();

  // Zero servings is rejected.
  await main.getByLabel("Servings", { exact: true }).fill("0");
  await main.getByRole("button", { name: "Save recipe" }).click();
  await expect(main.getByText("The servings must be at least 1.")).toBeVisible();

  // Fill in the recipe, with two ingredients.
  await main.getByLabel("Recipe name").fill("E2E lentil soup");
  await main.getByLabel("Servings", { exact: true }).fill("4");
  await main.getByLabel("Cook time (minutes)").fill("25");
  await main.getByLabel("Meal type").selectOption("dinner");
  const first = main.getByRole("group", { name: "Ingredient 1" });
  await first.getByLabel("Name").fill("Red lentils");
  await first.getByLabel("Quantity").fill("300");
  await first.getByLabel("Unit").fill("g");
  await main.getByRole("button", { name: "Add ingredient" }).click();
  const second = main.getByRole("group", { name: "Ingredient 2" });
  await expect(second.getByLabel("Name")).toBeFocused();
  await second.getByLabel("Name").fill("Onion");
  await second.getByLabel("Quantity").fill("1");
  await main.getByLabel("Steps").fill("Rinse the lentils.\nSimmer for 20 minutes.");
  await main.getByRole("button", { name: "Save recipe" }).click();

  // The recipe page.
  await expect(page).toHaveURL(/\/recipes\/[0-9a-f-]{36}\?saved=1$/);
  await expect(main.getByRole("heading", { level: 1, name: "E2E lentil soup" })).toBeVisible();
  await expect(main.getByText("Recipe saved.")).toBeVisible();
  await expect(main.getByText("4 servings · Cook 25 min")).toBeVisible();
  const ingredients = main.getByRole("region", { name: "Ingredients" }).getByRole("listitem");
  await expect(ingredients).toHaveText(["300 gRed lentils", "1Onion"]);
  await expect(main.getByRole("region", { name: "Steps" }).getByRole("listitem")).toHaveText([
    "Rinse the lentils.",
    "Simmer for 20 minutes.",
  ]);

  // Edit: rename and remove the second ingredient.
  await main.getByRole("link", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(main.getByLabel("Recipe name")).toHaveValue("E2E lentil soup");
  await main.getByLabel("Recipe name").fill("E2E spicy lentil soup");
  await main.getByRole("button", { name: "Remove ingredient 2" }).click();
  await main.getByRole("button", { name: "Save recipe" }).click();
  await expect(main.getByRole("heading", { level: 1, name: "E2E spicy lentil soup" })).toBeVisible();
  await expect(main.getByRole("region", { name: "Ingredients" }).getByRole("listitem")).toHaveText([
    "300 gRed lentils",
  ]);

  // List, search and filters.
  await page.goto("/recipes");
  await expect(main.getByRole("link", { name: "E2E spicy lentil soup" })).toBeVisible();
  await main.getByLabel("Search by name").fill("no such dish");
  await main.getByRole("button", { name: "Search" }).click();
  await expect(main.getByRole("heading", { name: "No recipes match" })).toBeVisible();
  await page.goto("/recipes?q=spicy&mealType=dinner");
  await expect(main.getByRole("link", { name: "E2E spicy lentil soup" })).toBeVisible();

  // Delete with confirmation.
  await main.getByRole("link", { name: "E2E spicy lentil soup" }).click();
  await main.getByRole("button", { name: "Delete" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete this recipe?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await main.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete recipe" }).click();
  await expect(page).toHaveURL(/\/recipes\?deleted=1$/);
  await expect(main.getByText("Recipe deleted.")).toBeVisible();
  await expect(main.getByRole("heading", { name: "No recipes yet" })).toBeVisible();
});

test("another user's recipe is not found", async ({ page, browser, baseURL }) => {
  await signUpAndVerify(page, baseURL!, "e2e-recipes-a");
  await completeRequiredOnboarding(page);
  await page.goto("/recipes/new");
  const main = page.getByRole("main");
  await main.getByLabel("Recipe name").fill("E2E private stew");
  await main.getByRole("group", { name: "Ingredient 1" }).getByLabel("Name").fill("Beans");
  await main.getByLabel("Steps").fill("Stew.");
  await main.getByRole("button", { name: "Save recipe" }).click();
  await expect(page).toHaveURL(/\?saved=1$/);
  const recipePath = new URL(page.url()).pathname;

  const other = await browser.newContext();
  const pageB = await other.newPage();
  await signUpAndVerify(pageB, baseURL!, "e2e-recipes-b");
  await completeRequiredOnboarding(pageB);
  for (const path of [recipePath, `${recipePath}/edit`]) {
    // The not-found page streams after loading.tsx, so the HTTP status can be 200; the content is what matters.
    await pageB.goto(path);
    await expect(pageB.getByRole("heading", { level: 1, name: "Recipe not found" })).toBeVisible();
    await expect(pageB.getByText("E2E private stew")).toHaveCount(0);
  }
  await pageB.goto("/recipes");
  await expect(pageB.getByRole("heading", { name: "No recipes yet" })).toBeVisible();
  await other.close();
});
