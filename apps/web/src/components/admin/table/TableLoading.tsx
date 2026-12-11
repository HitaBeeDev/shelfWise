import { Skeleton } from "@/components/ui/Skeleton";
import { SkeletonGroup } from "@/components/ui/SkeletonGroup";

/** Eight placeholder rows under one "Loading…" for screen readers. */
export function TableLoading({ label, rowClassName }: { label: string; rowClassName: string }) {
  return (
    <SkeletonGroup label={label} className="grid gap-2">
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className={rowClassName} />
      ))}
    </SkeletonGroup>
  );
}
