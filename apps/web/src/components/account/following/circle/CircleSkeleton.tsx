import { Skeleton } from "@/components/ui/Skeleton";

export function CircleSkeleton() {
  return (
    <div
      aria-hidden
      className="grid gap-6 pt-5 lg:grid-cols-[minmax(0,37fr)_minmax(0,63fr)] lg:gap-8 lg:pt-6"
    >
      <Skeleton className="h-80 w-full rounded-none" />
      <div className="grid content-start gap-3">
        <Skeleton className="h-11 w-full rounded-none" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}
