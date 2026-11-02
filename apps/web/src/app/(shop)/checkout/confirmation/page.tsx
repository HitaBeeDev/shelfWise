import { orderNumberSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { OrderConfirmation } from "@/components/shop/checkout/OrderConfirmation";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/checkout/confirmation">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Confirmation({ searchParams }: Pick<Props, "searchParams">) {
  const params = await searchParams;
  const parsed = orderNumberSchema.safeParse(one(params.order));
  if (!parsed.success) {
    return <p className="text-ink-muted">We couldn&apos;t find an order number in this link.</p>;
  }
  // `redirect_status` is what Stripe appends to the return URL after confirming.
  return (
    <OrderConfirmation orderNumber={parsed.data} redirectStatus={one(params.redirect_status)} />
  );
}

/** Where the payment step (and later Stripe) sends the browser after paying. */
export default function ConfirmationPage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-12 sm:px-6">
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Confirmation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
