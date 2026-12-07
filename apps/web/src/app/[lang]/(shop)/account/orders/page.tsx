import { Suspense } from "react";

import { EditionMotion } from "@/components/account/edition/EditionMotion";
import { EditionNav } from "@/components/account/edition/EditionNav";
import { OrderArchive } from "@/components/account/orders/OrderArchive";
import { OrdersMasthead } from "@/components/account/orders/OrdersMasthead";
import { WishlistMotion } from "@/components/account/wishlist/WishlistMotion";
import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server";
import { parseOrderFilters } from "@/lib/order-filters";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.orders");

type Props = PageProps<"/[lang]/account/orders">;

async function Archive({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const raw = params.page;
  const page = Number(Array.isArray(raw) ? raw[0] : raw);
  return (
    <OrderArchive
      page={Number.isInteger(page) && page > 0 ? page : 1}
      filters={parseOrderFilters(params)}
    />
  );
}

/**
 * ★ Account → My orders, "Your orders." (CHECKLIST 25.9): the order archive in the
 * Reader's Edition, quieter than its other pages: neutral, exact, the orders first.
 * Filters and the page live in the URL, as before. See docs/DESIGN.md "Account".
 */
export default function OrdersPage({ searchParams }: Props) {
  return (
    <div className="mx-auto w-full max-w-shell px-6 pb-16 md:px-12 lg:pb-20 xl:px-16">
      <EditionMotion />
      <WishlistMotion />
      <OrdersMasthead />
      <EditionNav />
      <Suspense fallback={<Skeleton className="mt-5 h-64 w-full rounded-none" />}>
        <Archive searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
