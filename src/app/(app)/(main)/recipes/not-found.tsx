import { SearchX } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export default function RecipeNotFound() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-h1">Recipe not found</h1>
      <Card>
      <EmptyState
        icon={SearchX}
        headingLevel={2}
        title="We could not find that recipe"
        description="It may have been deleted, or it is not one of your recipes."
        action={<ButtonLink href="/recipes" variant="secondary">Back to recipes</ButtonLink>}
      />
      </Card>
    </div>
  );
}
