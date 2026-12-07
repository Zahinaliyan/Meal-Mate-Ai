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

/** Records every rpc call and every filter applied to a delete. */
function createFake(options: { user: User; rpc?: { data: unknown; error: { code: string } | null }; deleted?: number }) {
  const rpc = vi.fn(async () => options.rpc ?? { data: "11111111-0000-4000-a000-000000000001", error: null });
  const deleteFilters: [string, unknown][] = [];
  const from = vi.fn(() => ({
    delete() {
      const chain = {
        eq(column: string, value: unknown) {
          deleteFilters.push([column, value]);
          return chain;
        },
        async select() {
          return { data: Array.from({ length: options.deleted ?? 1 }, () => ({ id: "x" })), error: null };
        },
      };
      return chain;
    },
  }));
  const auth = {
    getUser: vi.fn(async () => ({ data: { user: options.user }, error: options.user ? null : { status: 401 } })),
  };
  return { client: { rpc, from, auth }, rpc, from, deleteFilters };
}

const holder: { current: ReturnType<typeof createFake> | null } = { current: null };
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => holder.current!.client }));

const { createRecipeAction, updateRecipeAction, deleteRecipeAction } = await import("@/server/actions/recipes");
const { SIGNED_OUT_MESSAGE, VERIFY_EMAIL_MESSAGE, RECIPE_NOT_FOUND_MESSAGE } = await import(
  "@/server/actions/messages"
);

const USER_A = { id: "00000000-0000-4000-a000-00000000000a", email_confirmed_at: "2026-12-07T00:00:00Z" };
const RECIPE_ID = "11111111-0000-4000-a000-000000000001";

const VALID = {
  title: "Lentil soup",
  description: "",
  servings: "2",
  prepMinutes: "",
  cookMinutes: "",
  instructions: "Simmer.",
  mealType: "",
  visibility: "private",
  ingredientName: ["lentils"],
  ingredientQuantity: ["300"],
  ingredientUnit: ["g"],
};

function use(fake: ReturnType<typeof createFake>) {
  holder.current = fake;
  return fake;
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

describe("recipe actions: signed-out and unverified users", () => {
  beforeEach(() => {
    holder.current = null;
  });

  it("rejects a signed-out user without touching the database", async () => {
    const fake = use(createFake({ user: null }));
    const signedOut = { ok: false, formError: SIGNED_OUT_MESSAGE };
    await expect(createRecipeAction(null, formData(VALID))).resolves.toEqual(signedOut);
    await expect(updateRecipeAction(RECIPE_ID, null, formData(VALID))).resolves.toEqual(signedOut);
    await expect(deleteRecipeAction(RECIPE_ID)).resolves.toEqual(signedOut);
    expect(fake.rpc).not.toHaveBeenCalled();
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("rejects an unverified user", async () => {
    const fake = use(createFake({ user: { ...USER_A, email_confirmed_at: null } }));
    await expect(createRecipeAction(null, formData(VALID))).resolves.toEqual({
      ok: false,
      formError: VERIFY_EMAIL_MESSAGE,
    });
    expect(fake.rpc).not.toHaveBeenCalled();
  });
});

describe("recipe actions: signed-in user", () => {
  it("creates through save_recipe with no owner in the payload, then opens the recipe", async () => {
    const fake = use(createFake({ user: USER_A }));
    const location = await redirectOf(
      createRecipeAction(null, formData({ ...VALID, owner_id: "00000000-0000-4000-a000-00000000000b" })),
    );
    expect(location).toBe(`/recipes/${RECIPE_ID}?saved=1`);
    expect(fake.rpc).toHaveBeenCalledTimes(1);
    const [fn, args] = fake.rpc.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(fn).toBe("save_recipe");
    expect(args.p_recipe_id).toBeNull();
    expect(JSON.stringify(args)).not.toContain("owner");
    expect(JSON.stringify(args)).not.toContain("00000000-0000-4000-a000-00000000000b");
  });

  it("returns field errors and does not call the database for invalid input", async () => {
    const fake = use(createFake({ user: USER_A }));
    const result = await createRecipeAction(
      null,
      formData({ ...VALID, servings: "0", ingredientName: [""], ingredientQuantity: [""], ingredientUnit: [""] }),
    );
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { servings: ["The servings must be at least 1."], ingredients: ["Add at least one ingredient."] },
    });
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("reports another user's recipe as not found when updating (database answers P0002)", async () => {
    use(createFake({ user: USER_A, rpc: { data: null, error: { code: "P0002" } } }));
    await expect(updateRecipeAction(RECIPE_ID, null, formData(VALID))).resolves.toEqual({
      ok: false,
      formError: RECIPE_NOT_FOUND_MESSAGE,
    });
  });

  it("rejects a malformed recipe id before touching the database", async () => {
    const fake = use(createFake({ user: USER_A }));
    await expect(updateRecipeAction("../../etc", null, formData(VALID))).resolves.toEqual({
      ok: false,
      formError: RECIPE_NOT_FOUND_MESSAGE,
    });
    await expect(deleteRecipeAction({ id: RECIPE_ID })).resolves.toEqual({
      ok: false,
      formError: RECIPE_NOT_FOUND_MESSAGE,
    });
    expect(fake.rpc).not.toHaveBeenCalled();
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("deletes only with the signed-in user's id as owner", async () => {
    const fake = use(createFake({ user: USER_A }));
    expect(await redirectOf(deleteRecipeAction(RECIPE_ID))).toBe("/recipes?deleted=1");
    expect(fake.deleteFilters).toEqual([
      ["id", RECIPE_ID],
      ["owner_id", USER_A.id],
    ]);
  });

  it("reports a recipe it could not delete (not owned or gone) as not found", async () => {
    use(createFake({ user: USER_A, deleted: 0 }));
    await expect(deleteRecipeAction(RECIPE_ID)).resolves.toEqual({ ok: false, formError: RECIPE_NOT_FOUND_MESSAGE });
  });
});

describe("recipe actions: user B and user A's recipe", () => {
  const USER_B = { id: "00000000-0000-4000-a000-00000000000b", email_confirmed_at: "2026-12-07T00:00:00Z" };

  it("B cannot edit A's recipe: save_recipe finds no recipe for B (P0002)", async () => {
    const fake = use(createFake({ user: USER_B, rpc: { data: null, error: { code: "P0002" } } }));
    await expect(updateRecipeAction(RECIPE_ID, null, formData(VALID))).resolves.toEqual({
      ok: false,
      formError: RECIPE_NOT_FOUND_MESSAGE,
    });
    expect(fake.rpc).toHaveBeenCalledTimes(1);
  });

  it("B cannot delete A's recipe: the delete is scoped to B and removes nothing", async () => {
    const fake = use(createFake({ user: USER_B, deleted: 0 }));
    await expect(deleteRecipeAction(RECIPE_ID)).resolves.toEqual({ ok: false, formError: RECIPE_NOT_FOUND_MESSAGE });
    expect(fake.deleteFilters).toContainEqual(["owner_id", USER_B.id]);
  });
});
