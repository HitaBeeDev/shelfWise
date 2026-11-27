import { Suspense } from "react";

import { WishlistView } from "@/components/account/WishlistView";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { T } from "@/i18n/client";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.wishlist");

export default function WishlistPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.wishlist" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.wishlist" />
        </p>
      </div>
      {/* The hearts read the URL (useSearchParams) to come back after signing in. */}
      <Suspense fallback={<BookGridSkeleton count={4} />}>
        <WishlistView />
      </Suspense>
    </div>
  );
}
