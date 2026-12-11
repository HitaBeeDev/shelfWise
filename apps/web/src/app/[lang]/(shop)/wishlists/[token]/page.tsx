import { Suspense } from "react";

import { BookGridSkeleton } from "@/components/shop/BookGrid/BookGridSkeleton";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client/T";
import { tokenUrlMetadata } from "@/i18n/tokenUrlMetadata";

import { SharedWishlistFromParams } from "./SharedWishlistFromParams";

export const generateMetadata = tokenUrlMetadata("sharedList.meta");

export default function SharedWishlistPage({ params }: PageProps<"/[lang]/wishlists/[token]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="sharedList.error" />}>
        <Suspense fallback={<BookGridSkeleton count={5} />}>
          <SharedWishlistFromParams params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
