import { vi } from "vitest";

/**
 * A small fake of the Supabase server client for server-action tests.
 * It records which row an update targeted so tests can prove the action used
 * the signed-in user's id and nothing from the form.
 */
export type FakeUser = { id: string; email_confirmed_at: string | null } | null;

export function createFakeSupabase(options: {
  user: FakeUser;
  profile?: Record<string, unknown> | null;
  updateRowCount?: number;
  authErrors?: Partial<Record<"signIn" | "signUp" | "reset" | "updateUser", { code?: string; status?: number }>>;
  amr?: unknown;
}) {
  const updates: { values: unknown; column: string; id: unknown }[] = [];

  const from = vi.fn((table: string) => ({
    table,
    update(values: unknown) {
      return {
        eq(column: string, id: unknown) {
          return {
            async select() {
              updates.push({ values, column, id });
              const count = options.updateRowCount ?? 1;
              return { data: Array.from({ length: count }, () => ({ id })), error: null };
            },
          };
        },
      };
    },
    select() {
      return {
        eq() {
          return {
            async maybeSingle() {
              return { data: options.profile ?? null, error: null };
            },
          };
        },
      };
    },
  }));

  const auth = {
    getUser: vi.fn(async () => ({ data: { user: options.user }, error: options.user ? null : { status: 401 } })),
    getClaims: vi.fn(async () => ({ data: options.amr ? { claims: { amr: options.amr } } : null, error: null })),
    signInWithPassword: vi.fn(async () => ({ error: options.authErrors?.signIn ?? null })),
    signUp: vi.fn(async () => ({ error: options.authErrors?.signUp ?? null })),
    resetPasswordForEmail: vi.fn(async () => ({ error: options.authErrors?.reset ?? null })),
    resend: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({ error: options.authErrors?.updateUser ?? null })),
    signOut: vi.fn(async () => ({ error: null })),
  };

  return { client: { from, auth }, updates, from, auth };
}

/** next/navigation's redirect throws; this stand-in throws a recognizable error. */
export class RedirectError extends Error {
  constructor(public readonly location: string) {
    super(`REDIRECT ${location}`);
  }
}

export function formData(entries: Record<string, string | string[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    for (const item of Array.isArray(value) ? value : [value]) data.append(key, item);
  }
  return data;
}
