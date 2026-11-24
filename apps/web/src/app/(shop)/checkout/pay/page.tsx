import { orderNumberSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { RetryPayment } from "@/components/shop/checkout/RetryPayment";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Complete your payment",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/checkout/pay">;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Pay({ searchParams }: Pick<Props, "searchParams">) {
  const parsed = orderNumberSchema.safeParse(one((await searchParams).order));
  if (!parsed.success) {
    return <p className="text-ink-muted">We couldn&apos;t find an order number in this link.</p>;
  }
  return <RetryPayment orderNumber={parsed.data} />;
}

/** ★ Retry or change the payment of an unpaid order (CHECKLIST 25.8). */
export default function PayPage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Complete your payment</h1>
        <p className="text-ink-muted">
          Your order is reserved. Try again, or choose another way to pay.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Pay searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
