import type { Metadata } from "next";
import { Suspense } from "react";

import { OrderDetail } from "@/components/account/OrderDetail";
import { Skeleton } from "@/components/ui/Skeleton";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

type Props = PageProps<"/account/orders/[number]">;

// Static: reading the order number here would block prefetching (and a private page
// gains nothing from a per-order title).
export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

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
