import { Card } from "@/components/ui/card";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function PlannerLoading() {
  return (
    <LoadingRegion label="Loading your plan">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64 max-w-full rounded-sm" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((card) => (
            <Card as="div" key={card} className="flex flex-col gap-3">
              <Skeleton className="h-7 w-32 rounded-sm" />
              <Skeleton className="h-16 w-full rounded-sm" />
            </Card>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
