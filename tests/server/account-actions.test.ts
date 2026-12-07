import { describe, expect, it, vi } from "vitest";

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

const deleteUser = vi.fn<(id: string) => Promise<{ error: null | { message: string } }>>(
  async () => ({ error: null }),
);
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ auth: { admin: { deleteUser } } }),
}));

const { deleteAccountAction } = await import("@/server/actions/account");
const { DELETE_FAILED_MESSAGE, SIGNED_OUT_MESSAGE } = await import("@/server/actions/messages");

const USER_A = { id: "00000000-0000-4000-a000-00000000000a", email_confirmed_at: "x" };

describe("deleteAccountAction", () => {
  it("rejects a signed-out user", async () => {
    supabaseHolder.current = createFakeSupabase({ user: null });
    deleteUser.mockClear();
    await expect(deleteAccountAction(null, formData({ confirmation: "DELETE" }))).resolves.toEqual({
      ok: false,
      formError: SIGNED_OUT_MESSAGE,
    });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("requires typing DELETE", async () => {
    supabaseHolder.current = createFakeSupabase({ user: USER_A });
    deleteUser.mockClear();
    const result = await deleteAccountAction(null, formData({ confirmation: "delete" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { confirmation: expect.any(Array) } });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("deletes only the signed-in user, then signs out", async () => {
    const fake = createFakeSupabase({ user: USER_A });
    supabaseHolder.current = fake;
    deleteUser.mockClear();
    await expect(
      deleteAccountAction(null, formData({ confirmation: "DELETE", userId: "someone-else" })),
    ).rejects.toEqual(new RedirectError("/?deleted=1"));
    expect(deleteUser).toHaveBeenCalledExactlyOnceWith(USER_A.id);
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the session and reports failure if deletion fails", async () => {
    const fake = createFakeSupabase({ user: USER_A });
    supabaseHolder.current = fake;
    deleteUser.mockResolvedValueOnce({ error: { message: "boom" } });
    await expect(deleteAccountAction(null, formData({ confirmation: "DELETE" }))).resolves.toEqual({
      ok: false,
      formError: DELETE_FAILED_MESSAGE,
    });
    expect(fake.auth.signOut).not.toHaveBeenCalled();
  });
});
