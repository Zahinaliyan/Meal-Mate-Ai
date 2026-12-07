import { signOutAction } from "@/server/actions/auth";

/** A POST form, so sign-out cannot be triggered by a link or prefetch. */
export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button type="submit" className="border p-2">
        Sign out
      </button>
    </form>
  );
}
