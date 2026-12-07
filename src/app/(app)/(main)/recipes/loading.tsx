import { Card } from "@/components/ui/card";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function RecipesLoading() {
  return (
    <LoadingRegion label="Loading recipes">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-48 rounded-sm" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <Card as="div" key={card} className="flex flex-col gap-3">
              <Skeleton className="h-7 w-40 rounded-sm" />
              <Skeleton className="h-5 w-32 rounded-sm" />
            </Card>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
