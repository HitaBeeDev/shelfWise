import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";
import { ApiError } from "@/lib/api-error";

const SAMPLE_ERROR = new ApiError({
  statusCode: 503,
  error: "Service Unavailable",
  message: "Down",
  requestId: "req_7f3a9c",
});

export function StateSamples() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <SkeletonGroup label="Loading books…" className="grid grid-cols-2 gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="aspect-[2/3] w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </SkeletonGroup>
      <EmptyState
        title="No books match"
        description="Try removing the “Under 200 pages” filter."
        action={
          <Button variant="secondary" size="sm">
            Clear filters
          </Button>
        }
      />
      <ErrorState error={SAMPLE_ERROR} onRetry={() => undefined} />
    </div>
  );
}
