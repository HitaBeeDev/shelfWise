import type { Metadata } from "next";
import { Suspense } from "react";

import { SpecialOrders } from "@/components/account/SpecialOrders";
import { Skeleton } from "@/components/ui/Skeleton";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Special orders",
  robots: { index: false, follow: false },
};

export default function SpecialOrdersPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Special orders</h1>
        <p className="max-w-2xl text-ink-muted">
          Can&apos;t find a book here? We can get most books in print within a few working days.
          Tell us which one and we&apos;ll email you once it&apos;s in the shop, or if we can&apos;t
          get it. Nothing to pay until you order it.
        </p>
      </div>
      {/* useSearchParams (the title from a search) needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SpecialOrders />
      </Suspense>
    </div>
  );
}
