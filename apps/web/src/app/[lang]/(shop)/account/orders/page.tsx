import { Suspense } from "react";

import { EditionMotion } from "@/components/account/edition/motion/EditionMotion";
import { EditionNav } from "@/components/account/edition/nav/EditionNav";
import { OrdersMasthead } from "@/components/account/orders/OrdersMasthead/OrdersMasthead";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server/private-metadata";

import { OrderArchiveFromSearchParams } from "./OrderArchiveFromSearchParams";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.orders");

type Props = PageProps<"/[lang]/account/orders">;

export default function OrdersPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <WishlistMotion />
      <OrdersMasthead />
      <EditionNav />
      <Suspense fallback={<Skeleton className="mt-5 h-64 w-full rounded-none" />}>
        <OrderArchiveFromSearchParams searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
