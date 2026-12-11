import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SearchInsights } from "@/components/admin/search-insights/SearchInsights/SearchInsights";
import { Skeleton } from "@/components/ui/Skeleton";

export const instant = false;
export const metadata: Metadata = { title: "Search insights" };

export default function Page() {
  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Search insights"
        description="What readers search for, and what they don't find."
      />
      {/* useSearchParams needs a Suspense boundary under Cache Components. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SearchInsights />
      </Suspense>
    </div>
  );
}
