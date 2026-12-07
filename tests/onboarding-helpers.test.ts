import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { toProfileFormValues } from "@/lib/profile/form-values";
import {
  firstMissingRequiredStep,
  nextStepPath,
  previousStepPath,
  stepNumber,
} from "@/lib/profile/onboarding";

const { isRecentEmailLinkSession, RECOVERY_WINDOW_SECONDS } = await import(
  "@/server/services/auth-service"
);

describe("onboarding navigation", () => {
  it("numbers and links the seven questions in order", () => {
    expect(stepNumber("household")).toBe(1);
    expect(stepNumber("cuisines")).toBe(7);
    expect(nextStepPath("household")).toBe("/onboarding/meals");
    expect(nextStepPath("cuisines")).toBe("/onboarding/done");
    expect(previousStepPath("household")).toBeNull();
    expect(previousStepPath("meals")).toBe("/onboarding/household");
    expect(previousStepPath("done")).toBe("/onboarding/cuisines");
  });

  it("finds the first unanswered required question", () => {
    const empty = { household_size: null, meal_types: [], cooking_skill: null };
    expect(firstMissingRequiredStep(empty)).toBe("household");
    expect(firstMissingRequiredStep({ ...empty, household_size: 2 })).toBe("meals");
    expect(firstMissingRequiredStep({ household_size: 2, meal_types: ["dinner"], cooking_skill: null })).toBe("skill");
    expect(firstMissingRequiredStep({ household_size: 2, meal_types: ["dinner"], cooking_skill: "beginner" })).toBeNull();
  });
});

describe("toProfileFormValues", () => {
  it("gives a new profile empty values: nothing preselected", () => {
    expect(
      toProfileFormValues({
        household_size: null,
        meal_types: [],
        dietary_preferences: [],
        allergies: [],
        cooking_skill: null,
        weekly_budget: null,
        currency: null,
        cuisines: [],
      }),
    ).toEqual({
      householdSize: "",
      mealTypes: [],
      dietaryPreferences: [],
      allergens: [],
      otherFoodsToAvoid: "",
      cookingSkill: "",
      weeklyBudget: "",
      currency: "",
      cuisines: [],
    });
  });

  it("maps saved answers back to the form, capping household size at 6+", () => {
    expect(
      toProfileFormValues({
        household_size: 9,
        meal_types: ["dinner"],
        dietary_preferences: ["vegan"],
        allergies: ["peanuts", "olives"],
        cooking_skill: "advanced",
        weekly_budget: 85.5,
        currency: "EUR",
        cuisines: ["thai"],
      }),
    ).toMatchObject({
      householdSize: "6",
      allergens: ["peanuts"],
      otherFoodsToAvoid: "olives",
      weeklyBudget: "85.5",
      currency: "EUR",
    });
  });
});

describe("isRecentEmailLinkSession", () => {
  const now = 1_800_000_000;
  it("accepts an email-link (otp) sign-in inside the window", () => {
    expect(isRecentEmailLinkSession([{ method: "otp", timestamp: now - 60 }], now)).toBe(true);
  });

  it.each([
    [[{ method: "password", timestamp: now }]],
    [[{ method: "otp", timestamp: now - RECOVERY_WINDOW_SECONDS - 1 }]],
    [[{ method: "otp", timestamp: now + 60 }]],
    [[{ method: "otp", timestamp: "now" }]],
    [undefined],
    ["otp"],
  ])("rejects %j", (amr) => {
    expect(isRecentEmailLinkSession(amr, now)).toBe(false);
  });
});
