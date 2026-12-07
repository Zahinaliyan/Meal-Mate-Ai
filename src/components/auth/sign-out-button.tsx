import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signOutAction } from "@/server/actions/auth";

/** A POST form, so sign-out cannot be triggered by a link or prefetch. */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOutAction} className={className}>
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        icon={<LogOut aria-hidden="true" className="size-5" strokeWidth={1.5} />}
      >
        Sign out
      </Button>
    </form>
  );
}
