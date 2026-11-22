import type { Metadata } from "next";
import { Suspense } from "react";

import { WishlistView } from "@/components/account/WishlistView";
import { BookGridSkeleton } from "@/components/shop/BookGrid";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Wishlist",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Wishlist</h1>
        <p className="max-w-2xl text-ink-muted">
          Books you want to come back to, at today&apos;s price and stock.
        </p>
      </div>
      {/* The hearts read the URL (useSearchParams) to come back after signing in. */}
      <Suspense fallback={<BookGridSkeleton count={4} />}>
        <WishlistView />
      </Suspense>
    </div>
  );
}
