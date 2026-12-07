import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Permanently deletes an auth user. Every user-owned table references
 * users_profiles (or auth.users) with ON DELETE CASCADE, so this removes the
 * profile, recipes, plans, logs and pantry in the same transaction.
 *
 * Uses the service-role client: call ONLY with an id that came from
 * getUser() for the signed-in user, never with an id from a request.
 */
export async function deleteAuthUser(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(userId);
  return !error;
}
