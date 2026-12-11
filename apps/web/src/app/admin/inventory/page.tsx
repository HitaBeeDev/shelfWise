import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminInventory } from "@/components/admin/inventory/AdminInventory/AdminInventory";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Inventory"
        description="Stock levels, alert thresholds and restocking."
      />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminInventory />
      </Suspense>
    </div>
  );
}
