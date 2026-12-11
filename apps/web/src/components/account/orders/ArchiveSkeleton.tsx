import { Skeleton } from "@/components/ui/Skeleton";

export function ArchiveSkeleton() {
  return (
    <div aria-hidden className="grid gap-4 pt-4 lg:pt-5">
      <Skeleton className="h-12 w-full rounded-none" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-none" />
      ))}
    </div>
  );
}
