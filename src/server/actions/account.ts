"use server";

import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/auth/routes";
import { deleteAccountSchema } from "@/lib/validation/account";
import { pickFormFields, validationFailure, type ActionResult, type FormState } from "@/lib/validation/form";
import { DELETE_FAILED_MESSAGE, SIGNED_OUT_MESSAGE } from "@/server/actions/messages";
import { getAuthContext } from "@/server/auth/session";
import { deleteAuthUser } from "@/server/services/account-service";

/**
 * Deletes the signed-in user's account after they typed DELETE.
 * The id comes from getUser() only; the form carries no id at all.
 */
export async function deleteAccountAction(
  _prev: FormState,
  formData: FormData,
): Promise<ActionResult> {
  const auth = await getAuthContext();
  if (auth.status === "signed-out") {
    return { ok: false, formError: SIGNED_OUT_MESSAGE };
  }

  const parsed = deleteAccountSchema.safeParse(pickFormFields(formData, ["confirmation"]));
  if (!parsed.success) {
    return validationFailure(parsed.error);
  }

  const deleted = await deleteAuthUser(auth.user.id);
  if (!deleted) {
    return { ok: false, formError: DELETE_FAILED_MESSAGE };
  }

  // The user no longer exists: clear this browser's session cookies.
  await auth.supabase.auth.signOut({ scope: "local" });
  redirect(`${ROUTES.home}?deleted=1`);
}
