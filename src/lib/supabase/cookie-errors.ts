/**
 * Next.js throws this when a Server Component tries to set a cookie
 * (cookies are read-only while rendering). Matched by message because Next
 * does not export the error class (next/dist/.../request-cookies.js).
 */
const READ_ONLY_COOKIES_MESSAGE =
  "Cookies can only be modified in a Server Action or Route Handler";

export function isReadOnlyCookiesError(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith(READ_ONLY_COOKIES_MESSAGE);
}
