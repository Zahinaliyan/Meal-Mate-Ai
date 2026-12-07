import { SearchX } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function PlanNotFound() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1">Plan not found</h1>
      <Card>
        <EmptyState
          icon={SearchX}
          headingLevel={2}
          title="We could not find that plan"
          description="It may have been deleted, or it is not one of your plans."
          action={<ButtonLink href="/planner" variant="secondary">Back to planner</ButtonLink>}
        />
      </Card>
    </div>
  );
}
