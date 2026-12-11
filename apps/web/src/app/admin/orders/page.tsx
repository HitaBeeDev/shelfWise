import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminOrders } from "@/components/admin/orders/AdminOrders/AdminOrders";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
export const metadata: Metadata = { title: "Orders" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader title="Orders" description="Every order, with status actions." />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminOrders />
      </Suspense>
    </div>
  );
}
