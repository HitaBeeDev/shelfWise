import { Suspense } from "react";

import { EditionMotion } from "@/components/account/edition/motion/EditionMotion";
import { EditionNav } from "@/components/account/edition/nav/EditionNav";
import { CollectionSkeleton } from "@/components/account/wishlist/WishlistCollection/CollectionSkeleton";
import { WishlistCollection } from "@/components/account/wishlist/WishlistCollection/WishlistCollection";
import { WishlistMasthead } from "@/components/account/wishlist/WishlistMasthead/WishlistMasthead";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.wishlist");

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
