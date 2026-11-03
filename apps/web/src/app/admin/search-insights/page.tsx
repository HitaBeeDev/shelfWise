import type { Metadata } from "next";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const instant = false;
export const metadata: Metadata = { title: "Search insights" };

/** Placeholder until this section is built (CHECKLIST 5.1). */
export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Search insights"
        description="What readers search for, and what they don't find."
      />
      <EmptyState
        title="Coming next"
        description="This section is built in the next step of Phase 5."
      />
    </div>
  );
}
