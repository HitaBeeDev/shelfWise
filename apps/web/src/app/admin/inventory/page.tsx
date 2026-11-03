import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const instant = false;
export const metadata: Metadata = { title: "Inventory" };

/** Placeholder until this section is built (CHECKLIST 5.1). */
export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader title="Inventory" description="Stock levels and restocking." />
      <EmptyState
        title="Coming next"
        description="This section is built in the next step of Phase 5."
      />
    </div>
  );
}
