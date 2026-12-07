import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase, formData, RedirectError } from "./fake-supabase";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (location: string) => {
    throw new RedirectError(location);
  },
}));

const supabaseHolder: { current: ReturnType<typeof createFakeSupabase> | null } = { current: null };
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => supabaseHolder.current!.client,
}));

const { saveOnboardingStepAction, completeOnboardingAction, updateProfileSettingsAction } =
  await import("@/server/actions/profile");
const { SIGNED_OUT_MESSAGE, UNVERIFIED_MESSAGE, SAVE_FAILED_MESSAGE } = await import(
  "@/server/actions/messages"
);

const USER_A = { id: "00000000-0000-4000-a000-00000000000a", email_confirmed_at: "2026-12-07T00:00:00Z" };
const USER_B_ID = "00000000-0000-4000-a000-00000000000b";

const VALID_SETTINGS = {
  householdSize: "2",
  mealTypes: ["dinner"],
  dietaryPreferences: [],
  allergens: ["milk"],
  otherFoodsToAvoid: "",
  cookingSkill: "beginner",
  weeklyBudget: "60",
  currency: "USD",
  cuisines: [],
};

function use(fake: ReturnType<typeof createFakeSupabase>) {
  supabaseHolder.current = fake;
  return fake;
}

describe("profile actions reject users who are not signed in and verified", () => {
  beforeEach(() => {
    supabaseHolder.current = null;
  });

  it("rejects a signed-out user without touching the database", async () => {
    const fake = use(createFakeSupabase({ user: null }));
    await expect(
      saveOnboardingStepAction("household", null, formData({ householdSize: "2" })),
    ).resolves.toEqual({ ok: false, formError: SIGNED_OUT_MESSAGE });
    await expect(updateProfileSettingsAction(null, formData(VALID_SETTINGS))).resolves.toEqual({
      ok: false,
      formError: SIGNED_OUT_MESSAGE,
    });
    await expect(completeOnboardingAction()).resolves.toEqual({
      ok: false,
      formError: SIGNED_OUT_MESSAGE,
    });
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("rejects a user whose email is not verified", async () => {
    const fake = use(createFakeSupabase({ user: { id: USER_A.id, email_confirmed_at: null } }));
    await expect(
      saveOnboardingStepAction("household", null, formData({ householdSize: "2" })),
    ).resolves.toEqual({ ok: false, formError: UNVERIFIED_MESSAGE });
    expect(fake.from).not.toHaveBeenCalled();
  });
});

describe("profile actions only ever write the signed-in user's own profile", () => {
  it("ignores any id in the form and updates the getUser() id", async () => {
    const fake = use(createFakeSupabase({ user: USER_A }));
    const data = formData({ householdSize: "4", id: USER_B_ID, userId: USER_B_ID, user_id: USER_B_ID });

    await expect(saveOnboardingStepAction("household", null, data)).rejects.toEqual(
      new RedirectError("/onboarding/meals"),
    );
    expect(fake.updates).toEqual([
      { values: { household_size: 4 }, column: "id", id: USER_A.id },
    ]);
  });

  it("settings update targets the signed-in user even when the form names another user", async () => {
    const fake = use(createFakeSupabase({ user: USER_A }));
    const result = await updateProfileSettingsAction(
      null,
      formData({ ...VALID_SETTINGS, id: USER_B_ID }),
    );
    expect(result).toEqual({ ok: true, message: "Your preferences are saved." });
    expect(fake.updates).toHaveLength(1);
    expect(fake.updates[0]).toMatchObject({ column: "id", id: USER_A.id });
    expect(fake.updates[0]!.values).toEqual({
      household_size: 2,
      meal_types: ["dinner"],
      dietary_preferences: [],
      allergies: ["milk"],
      cooking_skill: "beginner",
      weekly_budget: 60,
      currency: "USD",
      cuisines: [],
    });
  });

  it("reports failure when RLS lets no row change (e.g. someone else's profile)", async () => {
    use(createFakeSupabase({ user: USER_A, updateRowCount: 0 }));
    await expect(updateProfileSettingsAction(null, formData(VALID_SETTINGS))).resolves.toEqual({
      ok: false,
      formError: SAVE_FAILED_MESSAGE,
    });
  });
});

describe("profile actions validate input before writing", () => {
  it("returns field errors and writes nothing for invalid answers", async () => {
    const fake = use(createFakeSupabase({ user: USER_A }));
    const result = await saveOnboardingStepAction(
      "budget",
      null,
      formData({ weeklyBudget: "-10", currency: "USD" }),
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { weeklyBudget: ["Budget cannot be negative."] },
    });
    expect(fake.updates).toHaveLength(0);
  });

  it("rejects an unknown step name", async () => {
    const fake = use(createFakeSupabase({ user: USER_A }));
    await expect(saveOnboardingStepAction("is_admin", null, formData({}))).resolves.toEqual({
      ok: false,
      formError: "Unknown onboarding step.",
    });
    expect(fake.updates).toHaveLength(0);
  });

  it("saves multi-select steps as lists", async () => {
    const fake = use(createFakeSupabase({ user: USER_A }));
    await expect(
      saveOnboardingStepAction("meals", null, formData({ mealTypes: ["breakfast", "dinner"] })),
    ).rejects.toEqual(new RedirectError("/onboarding/diet"));
    expect(fake.updates[0]!.values).toEqual({ meal_types: ["breakfast", "dinner"] });
  });
});

describe("completeOnboardingAction", () => {
  it("sends the user back to the first unanswered required question", async () => {
    const fake = use(
      createFakeSupabase({
        user: USER_A,
        profile: { household_size: 2, meal_types: [], cooking_skill: null, onboarding_completed_at: null },
      }),
    );
    await expect(completeOnboardingAction()).rejects.toEqual(
      new RedirectError("/onboarding/meals?missing=1"),
    );
    expect(fake.updates).toHaveLength(0);
  });

  it("marks onboarding complete for the signed-in user and goes to the dashboard", async () => {
    const fake = use(
      createFakeSupabase({
        user: USER_A,
        profile: { household_size: 2, meal_types: ["dinner"], cooking_skill: "beginner", onboarding_completed_at: null },
      }),
    );
    await expect(completeOnboardingAction()).rejects.toEqual(new RedirectError("/dashboard"));
    expect(fake.updates).toHaveLength(1);
    expect(fake.updates[0]).toMatchObject({ column: "id", id: USER_A.id });
    expect(fake.updates[0]!.values).toHaveProperty("onboarding_completed_at");
  });
});
