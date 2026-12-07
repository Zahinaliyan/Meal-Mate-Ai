import { describe, expect, it } from "vitest";
import { z } from "zod";

import { deleteAccountSchema } from "@/lib/validation/account";
import {
  allergiesStepSchema,
  budgetStepSchema,
  cuisinesStepSchema,
  dietStepSchema,
  householdStepSchema,
  mealsStepSchema,
  mergeAllergies,
  onboardingStepSchema,
  profileSettingsSchema,
  skillStepSchema,
  splitAllergies,
} from "@/lib/validation/profile";

function errorsOf(result: { error?: z.ZodError }): Partial<Record<string, string[]>> {
  return result.error ? z.flattenError(result.error).fieldErrors : {};
}

describe("household step (single choice, required)", () => {
  it.each([
    ["1", 1],
    ["5", 5],
    ["6", 6],
  ])("maps %j to %d", (input, expected) => {
    expect(householdStepSchema.parse({ householdSize: input })).toEqual({ householdSize: expected });
  });

  it.each([undefined, "", "0", "7", "-1", "2.5", "six"])("rejects %j", (input) => {
    const result = householdStepSchema.safeParse({ householdSize: input });
    expect(errorsOf(result).householdSize).toEqual(["Choose how many people you cook for."]);
  });

  it("rejects extra fields such as a user id", () => {
    expect(householdStepSchema.safeParse({ householdSize: "2", id: "x" }).success).toBe(false);
  });
});

describe("meals step (multi choice, at least one)", () => {
  it("accepts one or more known meals", () => {
    expect(mealsStepSchema.parse({ mealTypes: ["dinner"] })).toEqual({ mealTypes: ["dinner"] });
    expect(mealsStepSchema.safeParse({ mealTypes: ["breakfast", "lunch", "dinner", "snack"] }).success).toBe(true);
  });

  it("requires at least one meal", () => {
    expect(errorsOf(mealsStepSchema.safeParse({ mealTypes: [] })).mealTypes).toEqual([
      "Choose at least one meal to plan.",
    ]);
  });

  it("rejects unknown and duplicate meals", () => {
    expect(mealsStepSchema.safeParse({ mealTypes: ["brunch"] }).success).toBe(false);
    expect(mealsStepSchema.safeParse({ mealTypes: ["dinner", "dinner"] }).success).toBe(false);
  });
});

describe("optional multi-choice steps", () => {
  it("accept an empty selection", () => {
    expect(dietStepSchema.parse({ dietaryPreferences: [] })).toEqual({ dietaryPreferences: [] });
    expect(cuisinesStepSchema.parse({ cuisines: [] })).toEqual({ cuisines: [] });
  });

  it("reject values outside the fixed lists", () => {
    expect(dietStepSchema.safeParse({ dietaryPreferences: ["carnivore"] }).success).toBe(false);
    expect(cuisinesStepSchema.safeParse({ cuisines: ["martian"] }).success).toBe(false);
  });
});

describe("allergies step", () => {
  it("merges known allergens with free-text foods, deduplicated", () => {
    const result = allergiesStepSchema.parse({
      allergens: ["peanuts", "sesame"],
      otherFoodsToAvoid: " Mushrooms ,coriander,\nmushrooms, Peanuts ,, ",
    });
    expect(result).toEqual({ allergies: ["peanuts", "sesame", "Mushrooms", "coriander"] });
  });

  it("accepts nothing at all", () => {
    expect(allergiesStepSchema.parse({ allergens: [], otherFoodsToAvoid: "" })).toEqual({
      allergies: [],
    });
  });

  it("rejects more than 10 other foods", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `food${i}`).join(",");
    const result = allergiesStepSchema.safeParse({ allergens: [], otherFoodsToAvoid: eleven });
    expect(result.success).toBe(false);
  });

  it("rejects a food longer than 50 characters", () => {
    const result = allergiesStepSchema.safeParse({ allergens: [], otherFoodsToAvoid: "x".repeat(51) });
    expect(result.success).toBe(false);
  });

  it("rejects oversized free text before splitting it", () => {
    const result = allergiesStepSchema.safeParse({ allergens: [], otherFoodsToAvoid: "a,".repeat(5000) });
    expect(errorsOf(result).otherFoodsToAvoid).toEqual(["That list is too long."]);
  });

  it("rejects unknown allergens", () => {
    expect(allergiesStepSchema.safeParse({ allergens: ["gluten"], otherFoodsToAvoid: "" }).success).toBe(false);
  });
});

describe("skill step (single choice, required)", () => {
  it("accepts a known level and rejects others", () => {
    expect(skillStepSchema.parse({ cookingSkill: "beginner" })).toEqual({ cookingSkill: "beginner" });
    expect(errorsOf(skillStepSchema.safeParse({ cookingSkill: "" })).cookingSkill).toEqual([
      "Choose your cooking skill.",
    ]);
    expect(skillStepSchema.safeParse({ cookingSkill: "chef" }).success).toBe(false);
    expect(skillStepSchema.safeParse({}).success).toBe(false);
  });
});

describe("budget step", () => {
  it.each([
    ["75", 75],
    ["75.5", 75.5],
    [" 75.50 ", 75.5],
    ["0", 0],
  ])("accepts %j", (input, expected) => {
    expect(budgetStepSchema.parse({ weeklyBudget: input, currency: "USD" })).toEqual({
      weeklyBudget: expected,
      currency: "USD",
    });
  });

  it("treats empty as no budget (the step can be skipped)", () => {
    expect(budgetStepSchema.parse({ weeklyBudget: "", currency: "" })).toEqual({
      weeklyBudget: null,
      currency: null,
    });
  });

  it("rejects a negative budget with a clear message", () => {
    for (const input of ["-1", "-0.01", " -75"]) {
      expect(errorsOf(budgetStepSchema.safeParse({ weeklyBudget: input, currency: "USD" })).weeklyBudget).toEqual([
        "Budget cannot be negative.",
      ]);
    }
  });

  it.each(["abc", "1e5", "75.555", "1,000", "Infinity", "NaN"])("rejects the amount %j", (input) => {
    expect(budgetStepSchema.safeParse({ weeklyBudget: input, currency: "USD" }).success).toBe(false);
  });

  it("rejects amounts too large for the database or too long", () => {
    expect(budgetStepSchema.safeParse({ weeklyBudget: "100000000", currency: "USD" }).success).toBe(false);
    expect(budgetStepSchema.safeParse({ weeklyBudget: "1".repeat(21), currency: "USD" }).success).toBe(false);
  });

  it("requires a currency when a budget is given", () => {
    expect(errorsOf(budgetStepSchema.safeParse({ weeklyBudget: "50", currency: "" })).currency).toEqual([
      "Choose the currency for your budget.",
    ]);
  });

  it("rejects currencies outside the list", () => {
    expect(budgetStepSchema.safeParse({ weeklyBudget: "50", currency: "usd" }).success).toBe(false);
    expect(budgetStepSchema.safeParse({ weeklyBudget: "50", currency: "XYZ" }).success).toBe(false);
  });
});

describe("profileSettingsSchema", () => {
  const valid = {
    householdSize: "3",
    mealTypes: ["lunch", "dinner"],
    dietaryPreferences: ["vegan"],
    allergens: ["soy"],
    otherFoodsToAvoid: "olives",
    cookingSkill: "advanced",
    weeklyBudget: "120",
    currency: "GBP",
    cuisines: ["thai"],
  };

  it("parses every answer into database-ready values", () => {
    expect(profileSettingsSchema.parse(valid)).toEqual({
      householdSize: 3,
      mealTypes: ["lunch", "dinner"],
      dietaryPreferences: ["vegan"],
      allergies: ["soy", "olives"],
      cookingSkill: "advanced",
      weeklyBudget: 120,
      currency: "GBP",
      cuisines: ["thai"],
    });
  });

  it("keeps required answers required", () => {
    const errors = errorsOf(
      profileSettingsSchema.safeParse({ ...valid, householdSize: "", mealTypes: [], cookingSkill: "" }),
    );
    expect(errors.householdSize).toBeDefined();
    expect(errors.mealTypes).toBeDefined();
    expect(errors.cookingSkill).toBeDefined();
  });

  it("rejects a negative budget and a client-supplied id", () => {
    expect(profileSettingsSchema.safeParse({ ...valid, weeklyBudget: "-5" }).success).toBe(false);
    expect(profileSettingsSchema.safeParse({ ...valid, id: "someone-else" }).success).toBe(false);
  });
});

describe("allergy helpers", () => {
  it("split stored allergies back into known allergens and free text", () => {
    expect(splitAllergies(["peanuts", "olives", "soy"])).toEqual({
      allergens: ["peanuts", "soy"],
      otherFoodsToAvoid: ["olives"],
    });
  });

  it("merge without duplicates, ignoring case", () => {
    expect(mergeAllergies(["milk"], ["Milk", "kale"])).toEqual(["milk", "kale"]);
  });
});

describe("onboardingStepSchema", () => {
  it("accepts only known steps", () => {
    expect(onboardingStepSchema.safeParse("budget").success).toBe(true);
    expect(onboardingStepSchema.safeParse("done").success).toBe(false);
    expect(onboardingStepSchema.safeParse("__proto__").success).toBe(false);
  });
});

describe("deleteAccountSchema", () => {
  it("accepts DELETE exactly (surrounding spaces ignored)", () => {
    expect(deleteAccountSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(deleteAccountSchema.safeParse({ confirmation: " DELETE " }).success).toBe(true);
  });

  it.each(["", "delete", "Delete", "DELETE ME", "x".repeat(21)])("rejects %j", (input) => {
    expect(deleteAccountSchema.safeParse({ confirmation: input }).success).toBe(false);
  });
});
