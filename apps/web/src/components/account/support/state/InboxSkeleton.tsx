import { Skeleton } from "@/components/ui/Skeleton";

export function InboxSkeleton() {
  return (
    <div className="grid gap-px py-2">
      <Skeleton className="h-16 rounded-none" />
      <Skeleton className="h-16 rounded-none" />
      <Skeleton className="h-16 rounded-none" />
    </div>
  );
}
