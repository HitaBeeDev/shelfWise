import { Suspense } from "react";

import { OrderDetail } from "@/components/account/OrderDetail";
import { Skeleton } from "@/components/ui/Skeleton";
import { privateMetadata } from "@/i18n/server";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

type Props = PageProps<"/[lang]/account/orders/[number]">;

// Only the language, never the order number: reading that here would block prefetching
// (and a private page gains nothing from a per-order title).
export const generateMetadata = privateMetadata("accountPage.orderDetails");

async function Detail({ params }: Pick<Props, "params">) {
  return <OrderDetail number={decodeURIComponent((await params).number)} />;
}

export default function OrderPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Detail params={params} />
    </Suspense>
  );
}
