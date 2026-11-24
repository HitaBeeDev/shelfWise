import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminReturns } from "@/components/admin/after-sales/AdminReturns";

export const instant = false;
export const metadata: Metadata = { title: "Returns" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Returns"
        description="Open returns and claims. Approve, mark received (restocks the books), refund through the payment provider, or send a replacement; the customer gets an email at every step."
      />
      <AdminReturns />
    </div>
  );
}
