import { Suspense } from "react";

import { SpecialOrders } from "@/components/account/SpecialOrders";
import { Skeleton } from "@/components/ui/Skeleton";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.specialOrders");

export default function SpecialOrdersPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.specialOrders" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.specialOrders" />
        </p>
      </div>
      {/* useSearchParams (the title from a search) needs a Suspense boundary. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SpecialOrders />
      </Suspense>
    </div>
  );
}
