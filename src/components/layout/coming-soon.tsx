import { Hourglass } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ROUTES } from "@/lib/auth/routes";

/** Placeholder for sections that are not built yet (Thursday D3). No feature code. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <>
      <h1 className="text-h1">{title}</h1>
      <Card>
        <EmptyState
          icon={Hourglass}
          title="Coming soon"
          description={description}
          action={
            <ButtonLink href={ROUTES.dashboard} variant="secondary">
              Back to dashboard
            </ButtonLink>
          }
        />
      </Card>
    </>
  );
}
