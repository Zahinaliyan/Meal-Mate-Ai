import type { NextRequest } from "next/server";

import { DEFAULT_AFTER_SIGN_IN, ROUTES, isProtectedPath, isSignedOutOnlyPath } from "@/lib/auth/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 proxy (formerly middleware). Runs before every matched request:
 * 1. refreshes the Supabase session cookies;
 * 2. redirects signed-out users away from protected routes to sign-in.
 *
 * This is a first line of defense only. Every protected layout and every
 * server action verifies the user again with getUser().
 */
export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!isSignedIn && isProtectedPath(pathname)) {
    const signIn = new URL(ROUTES.signIn, request.url);
    signIn.searchParams.set("next", `${pathname}${search}`);
    return redirectWithSession(response, signIn);
  }

  if (isSignedIn && isSignedOutOnlyPath(pathname)) {
    return redirectWithSession(response, new URL(DEFAULT_AFTER_SIGN_IN, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except static files, image optimization and public images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
