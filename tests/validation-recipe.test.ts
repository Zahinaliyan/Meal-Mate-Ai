import { describe, expect, it } from "vitest";

import {
  escapeLikePattern,
  readRecipeForm,
  recipeFieldErrors,
  recipeFormSchema,
  recipeListQuerySchema,
  toSaveRecipePayload,
} from "@/lib/validation/recipe";

function form(entries: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}

const VALID = {
  title: "  Lentil soup ",
  description: "",
  servings: "4",
  prepMinutes: "10",
  cookMinutes: "",
  instructions: "Rinse the lentils.\n\n  Simmer for 25 minutes.  \n",
  mealType: "dinner",
  visibility: "private",
  ingredientName: ["red lentils", "onion", ""],
  ingredientQuantity: ["300", "1", ""],
  ingredientUnit: ["g", "", ""],
};

function parse(overrides: Record<string, string | string[]> = {}) {
  return recipeFormSchema.safeParse(readRecipeForm(form({ ...VALID, ...overrides })));
}

describe("recipeFormSchema", () => {
  it("accepts a valid recipe and normalizes it", () => {
    const result = parse();
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({
      title: "Lentil soup",
      description: null,
      servings: 4,
      prepMinutes: 10,
      cookMinutes: null,
      instructions: ["Rinse the lentils.", "Simmer for 25 minutes."],
      mealType: "dinner",
      visibility: "private",
      ingredients: [
        { name: "red lentils", quantity: 300, unit: "g" },
        { name: "onion", quantity: 1, unit: null },
      ],
    });
  });

  it("ignores completely empty ingredient rows but keeps the order of the rest", () => {
    const result = parse({ ingredientName: ["", "salt", "", "pepper"], ingredientQuantity: ["", "", "", ""], ingredientUnit: ["", "", "", ""] });
    expect(result.success && result.data.ingredients.map((i) => i.name)).toEqual(["salt", "pepper"]);
  });

  it("rejects an empty ingredient list", () => {
    const result = parse({ ingredientName: [""], ingredientQuantity: [""], ingredientUnit: [""] });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(recipeFieldErrors(result.error).ingredients).toEqual(["Add at least one ingredient."]);
  });

  it("rejects a row with a quantity but no name, and points at that row", () => {
    const result = parse({ ingredientName: ["salt", ""], ingredientQuantity: ["", "2"], ingredientUnit: ["", "g"] });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(recipeFieldErrors(result.error)["ingredients.1.name"]).toEqual(["Enter the ingredient name."]);
  });

  it.each([
    ["0", "The servings must be at least 1."],
    ["", "Enter the servings."],
    ["-2", "Enter the servings as a whole number."],
    ["2.5", "Enter the servings as a whole number."],
    ["101", "The servings must be at most 100."],
  ])("rejects servings %j", (servings, message) => {
    const result = parse({ servings });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(recipeFieldErrors(result.error).servings).toEqual([message]);
  });

  it("requires a title and at least one instruction step", () => {
    const result = parse({ title: "   ", instructions: "  \n \n" });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = recipeFieldErrors(result.error);
    expect(errors.title).toEqual(["Enter a recipe name."]);
    expect(errors.instructions).toEqual(["Add at least one step."]);
  });

  it("enforces length limits", () => {
    const tooMany = Array.from({ length: 51 }, (_, i) => `item ${i}`);
    const result = parse({
      title: "x".repeat(201),
      ingredientName: tooMany,
      ingredientQuantity: tooMany.map(() => ""),
      ingredientUnit: tooMany.map(() => ""),
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = recipeFieldErrors(result.error);
    expect(errors.title?.[0]).toMatch(/at most 200/);
    expect(errors.ingredients?.[0]).toMatch(/at most 50 ingredients/);
  });

  it("rejects negative or malformed quantities and unknown enums", () => {
    const result = parse({ ingredientQuantity: ["-1", "abc", ""], mealType: "brunch", visibility: "friends" });
    expect(result.success).toBe(false);
    if (result.success) return;
    const errors = recipeFieldErrors(result.error);
    expect(errors["ingredients.0.quantity"]).toEqual(["Enter a quantity like 2 or 0.5."]);
    expect(errors["ingredients.1.quantity"]).toEqual(["Enter a quantity like 2 or 0.5."]);
    expect(errors.mealType).toBeDefined();
    expect(errors.visibility).toBeDefined();
  });

  it("rejects unknown fields such as an owner id", () => {
    const input = { ...readRecipeForm(form(VALID)), owner_id: "00000000-0000-4000-a000-00000000000b" };
    expect(recipeFormSchema.safeParse(input).success).toBe(false);
  });

  it("readRecipeForm never picks up an owner id from the form", () => {
    expect(readRecipeForm(form({ ...VALID, owner_id: "someone-else" }))).not.toHaveProperty("owner_id");
  });
});

describe("toSaveRecipePayload", () => {
  it("builds the save_recipe payload with no owner field", () => {
    const result = parse();
    if (!result.success) throw new Error("expected valid");
    const payload = toSaveRecipePayload(result.data);
    expect(payload.recipe).not.toHaveProperty("owner_id");
    expect(payload.recipe).toMatchObject({ title: "Lentil soup", servings: 4, prep_minutes: 10, cook_minutes: null });
    expect(payload.ingredients).toEqual([
      { name: "red lentils", quantity: 300, unit: "g" },
      { name: "onion", quantity: 1, unit: null },
    ]);
  });
});

describe("recipe list query", () => {
  it("falls back to safe defaults for bad URL values", () => {
    expect(recipeListQuerySchema.parse({ q: "  soup ", mealType: "brunch", visibility: "x", page: "-3" })).toEqual({
      q: "soup",
      mealType: undefined,
      visibility: undefined,
      page: 1,
    });
  });

  it("escapes LIKE wildcards in searches", () => {
    expect(escapeLikePattern("50%_off\\")).toBe("50\\%\\_off\\\\");
  });
});
