import { Skeleton } from "@/components/ui/Skeleton";

export function BookSkeleton() {
  return (
    <div aria-hidden className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
      <Skeleton className="mx-auto aspect-[2/3] w-full max-w-sm" />
      <div className="grid content-start gap-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}
