import { Suspense } from "react";

import { EditionMotion } from "@/components/account/edition/EditionMotion";
import { EditionNav } from "@/components/account/edition/EditionNav";
import {
  CollectionSkeleton,
  WishlistCollection,
} from "@/components/account/wishlist/WishlistCollection";
import { WishlistMasthead } from "@/components/account/wishlist/WishlistMasthead";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.wishlist");

/** See docs/DESIGN.md "Account". */
export default function WishlistPage() {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <WishlistMotion />
      <WishlistMasthead />
      <EditionNav />
      <Suspense fallback={<CollectionSkeleton />}>
        <WishlistCollection />
      </Suspense>
    </div>
  );
}
