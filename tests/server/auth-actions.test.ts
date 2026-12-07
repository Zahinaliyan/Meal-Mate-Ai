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

const actions = await import("@/server/actions/auth");
const { AUTH_MESSAGES } = await import("@/server/services/auth-service");

function use(fake: ReturnType<typeof createFakeSupabase>) {
  supabaseHolder.current = fake;
  return fake;
}

const NOW = Math.floor(Date.now() / 1000);

describe("signInAction", () => {
  it("redirects to a safe next path after sign-in", async () => {
    use(createFakeSupabase({ user: null }));
    await expect(
      actions.signInAction(null, formData({ email: "a@example.test", password: "x", next: "/planner?week=2" })),
    ).rejects.toEqual(new RedirectError("/planner?week=2"));
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/sign-in"])(
    "ignores the unsafe next path %j",
    async (next) => {
      use(createFakeSupabase({ user: null }));
      await expect(
        actions.signInAction(null, formData({ email: "a@example.test", password: "x", next })),
      ).rejects.toEqual(new RedirectError("/dashboard"));
    },
  );

  it.each([
    [{ code: "invalid_credentials", status: 400 }],
    [{ code: "user_not_found", status: 400 }],
    [{ code: "unexpected_failure", status: 500 }],
  ])("gives the same message for %j", async (error) => {
    use(createFakeSupabase({ user: null, authErrors: { signIn: error } }));
    await expect(
      actions.signInAction(null, formData({ email: "A@Example.test", password: "x" })),
    ).resolves.toEqual({
      ok: false,
      formError: AUTH_MESSAGES.invalidCredentials,
      values: { email: "a@example.test" },
    });
  });

  it("reports rate limiting", async () => {
    use(createFakeSupabase({ user: null, authErrors: { signIn: { code: "over_request_rate_limit", status: 429 } } }));
    await expect(
      actions.signInAction(null, formData({ email: "a@example.test", password: "x" })),
    ).resolves.toMatchObject({ formError: AUTH_MESSAGES.rateLimited });
  });

  it("never echoes the password back", async () => {
    use(createFakeSupabase({ user: null }));
    const result = await actions.signInAction(null, formData({ email: "bad", password: "secret1" }));
    expect(JSON.stringify(result)).not.toContain("secret1");
  });
});

describe("signUpAction", () => {
  it("validates before calling Supabase", async () => {
    const fake = use(createFakeSupabase({ user: null }));
    const result = await actions.signUpAction(
      null,
      formData({ email: "a@example.test", password: "short", confirmPassword: "short" }),
    );
    expect(result).toMatchObject({ ok: false, fieldErrors: { password: expect.any(Array) } });
    expect(fake.auth.signUp).not.toHaveBeenCalled();
  });

  it("goes to the verify-email page on success (also for existing emails)", async () => {
    const fake = use(createFakeSupabase({ user: null }));
    await expect(
      actions.signUpAction(
        null,
        formData({ email: "a@example.test", password: "Passw0rd", confirmPassword: "Passw0rd" }),
      ),
    ).rejects.toEqual(new RedirectError("/verify-email"));
    expect(fake.auth.signUp).toHaveBeenCalledWith({ email: "a@example.test", password: "Passw0rd" });
  });
});

describe("forgotPasswordAction", () => {
  it.each([null, { code: "over_email_send_rate_limit", status: 429 }, { code: "user_not_found", status: 404 }])(
    "answers the same way whatever Supabase returns (%j)",
    async (error) => {
      use(createFakeSupabase({ user: null, authErrors: error ? { reset: error } : {} }));
      await expect(
        actions.forgotPasswordAction(null, formData({ email: "a@example.test" })),
      ).resolves.toEqual({ ok: true, message: AUTH_MESSAGES.checkEmail });
    },
  );
});

describe("resetPasswordAction", () => {
  const valid = formData({ password: "N3wPassword", confirmPassword: "N3wPassword" });

  it("rejects a signed-out user", async () => {
    const fake = use(createFakeSupabase({ user: null }));
    await expect(actions.resetPasswordAction(null, valid)).resolves.toEqual({
      ok: false,
      formError: AUTH_MESSAGES.linkInvalid,
    });
    expect(fake.auth.updateUser).not.toHaveBeenCalled();
  });

  it("rejects a session that did not come from a recent email link", async () => {
    const fake = use(
      createFakeSupabase({
        user: { id: "a", email_confirmed_at: "x" },
        amr: [{ method: "password", timestamp: NOW }],
      }),
    );
    await expect(actions.resetPasswordAction(null, valid)).resolves.toMatchObject({ ok: false });
    expect(fake.auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and signs out other sessions", async () => {
    const fake = use(
      createFakeSupabase({
        user: { id: "a", email_confirmed_at: "x" },
        amr: [{ method: "otp", timestamp: NOW - 60 }],
      }),
    );
    await expect(actions.resetPasswordAction(null, valid)).rejects.toEqual(new RedirectError("/dashboard"));
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ password: "N3wPassword" });
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "others" });
  });
});
