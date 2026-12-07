import { Card } from "@/components/ui/card";
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

/** Dashboard skeleton: same layout as the page, announced once as loading. */
export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading your dashboard">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-64 max-w-full rounded-sm" />
          <Skeleton className="h-5 w-48 rounded-sm" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1, 2, 3].map((card) => (
            <Card as="div" key={card} className="flex flex-col gap-4">
              <Skeleton className="h-7 w-40 rounded-sm" />
              <Skeleton className="h-16 w-full rounded-sm" />
              <Skeleton className="h-12 w-36 rounded-pill" />
            </Card>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
