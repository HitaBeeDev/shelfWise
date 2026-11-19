import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSpecialOrders } from "@/components/admin/special-orders/AdminSpecialOrders";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
export const metadata: Metadata = { title: "Special orders" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Special orders"
        description="Books customers asked for that aren't in the catalog. Add the book, then mark the request available; the customer gets an email."
      />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminSpecialOrders />
      </Suspense>
    </div>
  );
}
