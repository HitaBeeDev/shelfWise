import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminCustomers } from "@/components/admin/customers/AdminCustomers/AdminCustomers";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Customers"
        description="Registered customers with their orders and lifetime value."
      />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <AdminCustomers />
      </Suspense>
    </div>
  );
}
