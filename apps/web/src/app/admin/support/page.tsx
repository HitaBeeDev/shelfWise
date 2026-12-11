import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminSupport } from "@/components/admin/after-sales/AdminSupport/AdminSupport";

export const instant = false;
export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Support"
        description="Messages from customers, oldest first. Your answer is emailed and shows in their account."
      />
      <AdminSupport />
    </div>
  );
}
