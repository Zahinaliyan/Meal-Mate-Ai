import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { safeRedirectPath } from "@/lib/auth/redirect";
import { ROUTES } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/server";

/** Only the two link types this app sends. Anything else is rejected. */
const ALLOWED_TYPES = new Set<EmailOtpType>(["email", "recovery"]);
const MAX_TOKEN_HASH_LENGTH = 256;

/**
 * Landing route for email links (sign-up confirmation and password recovery).
 * The link carries a one-time token hash; verifyOtp checks it on the server
 * and, if valid, stores the session in cookies. Works on any device, unlike
 * the PKCE code flow, which needs the browser that started the request.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const failureTarget =
    type === "recovery" ? `${ROUTES.forgotPassword}?error=link` : `${ROUTES.signIn}?error=link`;

  if (
    !tokenHash ||
    tokenHash.length > MAX_TOKEN_HASH_LENGTH ||
    !type ||
    !ALLOWED_TYPES.has(type)
  ) {
    redirect(failureTarget);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    redirect(failureTarget);
  }

  if (type === "recovery") {
    redirect(ROUTES.resetPassword);
  }
  // A new account goes to onboarding; the app layout sends finished users on.
  redirect(safeRedirectPath(searchParams.get("next"), ROUTES.onboarding));
}
