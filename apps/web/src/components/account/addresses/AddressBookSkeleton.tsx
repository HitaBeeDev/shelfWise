import { Skeleton } from "@/components/ui/Skeleton";

export function AddressBookSkeleton() {
  return (
    <div className="grid gap-4 py-6 md:grid-cols-2">
      <Skeleton className="h-48 rounded-none" />
      <Skeleton className="h-48 rounded-none" />
    </div>
  );
}
