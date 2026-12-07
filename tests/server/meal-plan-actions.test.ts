import { beforeEach, describe, expect, it, vi } from "vitest";

import { formData, RedirectError } from "./fake-supabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (location: string) => {
    throw new RedirectError(location);
  },
}));

type User = { id: string; email_confirmed_at: string | null } | null;
type Op = "select" | "insert" | "update" | "delete";
type Query = { table: string; op: Op; values?: unknown; filters: [string, string, unknown][] };
type Reply = { data: unknown; error: { code: string } | null };

/**
 * A fake Supabase client: every query is recorded with its filters, and
 * `respond` decides the answer. Behaves like RLS when told which rows the
 * signed-in user owns.
 */
function createFake(user: User, respond: (query: Query) => Reply) {
  const queries: Query[] = [];
  const from = vi.fn((table: string) => {
    const query: Query = { table, op: "select", filters: [] };
    let recorded = false;
    const run = () => {
      if (!recorded) {
        queries.push(query);
        recorded = true;
      }
      return Promise.resolve(respond(query));
    };
    const chain: Record<string, unknown> = {};
    const filter = (kind: string) => (column: string, value: unknown) => {
      query.filters.push([kind, column, value]);
      return chain;
    };
    Object.assign(chain, {
      select: () => chain,
      insert: (values: unknown) => ((query.op = "insert"), (query.values = values), chain),
      update: (values: unknown) => ((query.op = "update"), (query.values = values), chain),
      delete: () => ((query.op = "delete"), chain),
      eq: filter("eq"),
      lte: filter("lte"),
      gte: filter("gte"),
      order: () => chain,
      limit: () => chain,
      single: run,
      maybeSingle: run,
      then: (resolve: (value: Reply) => unknown, reject: (error: unknown) => unknown) => run().then(resolve, reject),
    });
    return chain;
  });
  const auth = {
    getUser: vi.fn(async () => ({ data: { user }, error: user ? null : { status: 401 } })),
  };
  return { client: { from, auth }, from, queries };
}

const holder: { current: ReturnType<typeof createFake> | null } = { current: null };
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => holder.current!.client }));

const { createPlanAction, addMealAction, moveMealAction, removeMealAction, deletePlanAction } = await import(
  "@/server/actions/meal-plans"
);
const messages = await import("@/server/actions/messages");

const USER_A = { id: "00000000-0000-4000-a000-00000000000a", email_confirmed_at: "2026-12-07T00:00:00Z" };
const USER_B = { id: "00000000-0000-4000-a000-00000000000b", email_confirmed_at: "2026-12-07T00:00:00Z" };
const PLAN_ID = "22222222-0000-4000-a000-000000000001";
const NEW_PLAN_ID = "22222222-0000-4000-a000-000000000002";
const MEAL_ID = "33333333-0000-4000-a000-000000000001";
const RECIPE_ID = "11111111-0000-4000-a000-000000000001";
const PLAN_A = {
  id: PLAN_ID,
  title: null,
  start_date: "2026-12-07",
  end_date: "2026-12-13",
  status: "active",
  weekly_budget: null,
};

function eqValue(query: Query, column: string) {
  return query.filters.find(([kind, col]) => kind === "eq" && col === column)?.[2];
}

/** Rows owned by user A; any other user sees nothing (like RLS). */
function ownedByA(signedIn: string) {
  return (query: Query): Reply => {
    const mine = signedIn === USER_A.id && eqValue(query, "owner_id") === USER_A.id;
    if (query.table === "users_profiles") return { data: { household_size: 2 }, error: null };
    if (query.table === "meal_plans" && query.op === "select") return { data: mine ? PLAN_A : null, error: null };
    if (query.table === "meal_plans" && query.op === "insert") return { data: { id: NEW_PLAN_ID }, error: null };
    if (query.table === "meal_plans" && query.op === "delete") return { data: mine ? [{ id: PLAN_ID }] : [], error: null };
    if (query.table === "recipes") {
      return { data: mine ? { id: RECIPE_ID, title: "Soup", servings: 3, meal_type: null } : null, error: null };
    }
    if (query.table === "planned_meals" && query.op === "insert") return { data: null, error: null };
    if (query.table === "planned_meals") return { data: [{ id: MEAL_ID }], error: null };
    return { data: null, error: null };
  };
}

function use(user: User, respond?: (query: Query) => Reply) {
  holder.current = createFake(user, respond ?? ownedByA(user?.id ?? ""));
  return holder.current;
}

async function redirectOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof RedirectError) return error.location;
    throw error;
  }
  return null;
}

const PLAN_FORM = { title: "", startDate: "2026-12-07", days: "7", weeklyBudget: "" };
const MEAL_FORM = { recipeId: RECIPE_ID, date: "2026-12-09", mealType: "dinner", servings: "" };
const NOT_FOUND = { ok: false, formError: messages.PLAN_NOT_FOUND_MESSAGE };

beforeEach(() => {
  holder.current = null;
});

describe("planner actions: signed-out users", () => {
  it("rejects every action without touching the database", async () => {
    const fake = use(null);
    const signedOut = { ok: false, formError: messages.SIGNED_OUT_MESSAGE };
    await expect(createPlanAction(null, formData(PLAN_FORM))).resolves.toEqual(signedOut);
    await expect(addMealAction(PLAN_ID, null, formData(MEAL_FORM))).resolves.toEqual(signedOut);
    await expect(moveMealAction(PLAN_ID, MEAL_ID, null, formData(MEAL_FORM))).resolves.toEqual(signedOut);
    await expect(removeMealAction(PLAN_ID, MEAL_ID)).resolves.toEqual(signedOut);
    await expect(deletePlanAction(PLAN_ID)).resolves.toEqual(signedOut);
    expect(fake.from).not.toHaveBeenCalled();
  });
});

describe("planner actions: creating a plan", () => {
  it("creates an active plan with the computed end date and no owner from the form", async () => {
    const fake = use(USER_A);
    const location = await redirectOf(
      createPlanAction(null, formData({ ...PLAN_FORM, weeklyBudget: "80", owner_id: USER_B.id })),
    );
    expect(location).toBe(`/planner/${NEW_PLAN_ID}?created=1`);
    const insert = fake.queries.find((q) => q.table === "meal_plans" && q.op === "insert");
    expect(insert?.values).toEqual({
      title: null,
      start_date: "2026-12-07",
      end_date: "2026-12-13",
      household_size: 2,
      weekly_budget: 80,
      status: "active",
    });
  });

  it("handles an overlapping active plan with a clear message and a link to that plan", async () => {
    use(USER_A, (query) => {
      if (query.table === "meal_plans" && query.op === "insert") return { data: null, error: { code: "23P01" } };
      return ownedByA(USER_A.id)(query);
    });
    await expect(createPlanAction(null, formData(PLAN_FORM))).resolves.toEqual({
      ok: false,
      formError: messages.PLAN_OVERLAP_MESSAGE,
      formErrorLink: { href: `/planner/${PLAN_ID}`, label: "Open the existing plan" },
      fieldErrors: { startDate: ["These days overlap another active plan."] },
    });
  });

  it("returns field errors for 8 days without touching the database", async () => {
    const fake = use(USER_A);
    const result = await createPlanAction(null, formData({ ...PLAN_FORM, days: "8" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { days: expect.any(Array) } });
    expect(fake.from).not.toHaveBeenCalled();
  });
});

describe("planner actions: meals in my own plan", () => {
  it("adds my own recipe, defaulting servings to the recipe's", async () => {
    const fake = use(USER_A);
    await expect(addMealAction(PLAN_ID, null, formData(MEAL_FORM))).resolves.toEqual({
      ok: true,
      message: "Meal added.",
    });
    const insert = fake.queries.find((q) => q.table === "planned_meals" && q.op === "insert");
    expect(insert?.values).toEqual({
      meal_plan_id: PLAN_ID,
      recipe_id: RECIPE_ID,
      date: "2026-12-09",
      meal_type: "dinner",
      servings: 3,
    });
  });

  it.each(["2026-12-06", "2026-12-14"])("rejects %s (outside the plan) before writing", async (date) => {
    const fake = use(USER_A);
    const result = await addMealAction(PLAN_ID, null, formData({ ...MEAL_FORM, date }));
    expect(result).toEqual({ ok: false, fieldErrors: { date: ["Choose a day from Mon 7 Dec to Sun 13 Dec."] } });
    expect(fake.queries.some((q) => q.table === "planned_meals")).toBe(false);
  });

  it("rejects a recipe that is not mine (Q2), even if the database would allow a public one", async () => {
    const fake = use(USER_A, (query) =>
      query.table === "recipes" ? { data: null, error: null } : ownedByA(USER_A.id)(query),
    );
    const result = await addMealAction(PLAN_ID, null, formData(MEAL_FORM));
    expect(result).toMatchObject({ ok: false, formError: messages.MEAL_RECIPE_NOT_ALLOWED_MESSAGE });
    const recipeQuery = fake.queries.find((q) => q.table === "recipes");
    expect(eqValue(recipeQuery!, "owner_id")).toBe(USER_A.id);
    expect(fake.queries.some((q) => q.table === "planned_meals")).toBe(false);
  });

  it("moves and removes meals only within the checked plan", async () => {
    const fake = use(USER_A);
    await expect(
      moveMealAction(PLAN_ID, MEAL_ID, null, formData({ date: "2026-12-13", mealType: "lunch" })),
    ).resolves.toEqual({ ok: true, message: "Meal moved." });
    await expect(removeMealAction(PLAN_ID, MEAL_ID)).resolves.toEqual({ ok: true, message: "Meal removed." });
    for (const query of fake.queries.filter((q) => q.table === "planned_meals")) {
      expect(eqValue(query, "meal_plan_id")).toBe(PLAN_ID);
      expect(eqValue(query, "id")).toBe(MEAL_ID);
    }
  });

  it("reports a meal that is not in this plan as not found", async () => {
    use(USER_A, (query) =>
      query.table === "planned_meals" ? { data: [], error: null } : ownedByA(USER_A.id)(query),
    );
    await expect(removeMealAction(PLAN_ID, MEAL_ID)).resolves.toEqual({
      ok: false,
      formError: messages.MEAL_NOT_FOUND_MESSAGE,
    });
  });
});

describe("planner actions: user B and user A's plan", () => {
  it("cannot add, move or remove meals in A's plan, or delete it", async () => {
    const fake = use(USER_B);
    await expect(addMealAction(PLAN_ID, null, formData(MEAL_FORM))).resolves.toEqual(NOT_FOUND);
    await expect(moveMealAction(PLAN_ID, MEAL_ID, null, formData(MEAL_FORM))).resolves.toEqual(NOT_FOUND);
    await expect(removeMealAction(PLAN_ID, MEAL_ID)).resolves.toEqual(NOT_FOUND);
    await expect(deletePlanAction(PLAN_ID)).resolves.toEqual(NOT_FOUND);
    expect(fake.queries.some((q) => q.table === "planned_meals")).toBe(false);
    for (const query of fake.queries.filter((q) => q.table === "meal_plans")) {
      expect(eqValue(query, "owner_id")).toBe(USER_B.id);
    }
  });

  it("rejects malformed ids before touching the database", async () => {
    const fake = use(USER_A);
    await expect(addMealAction("not-a-uuid", null, formData(MEAL_FORM))).resolves.toEqual(NOT_FOUND);
    await expect(removeMealAction(PLAN_ID, 42)).resolves.toEqual(NOT_FOUND);
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("A deletes their own plan", async () => {
    use(USER_A);
    expect(await redirectOf(deletePlanAction(PLAN_ID))).toBe("/planner?deleted=1");
  });
});
