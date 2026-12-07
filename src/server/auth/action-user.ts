import "server-only";

import type { ActionResult } from "@/lib/validation/form";
import { SIGNED_OUT_MESSAGE, VERIFY_EMAIL_MESSAGE } from "@/server/actions/messages";
import { getAuthContext } from "@/server/auth/session";

/**
 * For server actions: the verified signed-in user and their RLS-scoped client,
 * or the ActionResult to return. The user id always comes from getUser(),
 * never from the form.
 */
export async function requireActionUser() {
  const auth = await getAuthContext();
  if (auth.status === "signed-out") {
    return { ok: false as const, result: { ok: false, formError: SIGNED_OUT_MESSAGE } satisfies ActionResult };
  }
  if (auth.status === "unverified") {
    return { ok: false as const, result: { ok: false, formError: VERIFY_EMAIL_MESSAGE } satisfies ActionResult };
  }
  return { ok: true as const, user: auth.user, supabase: auth.supabase };
}
