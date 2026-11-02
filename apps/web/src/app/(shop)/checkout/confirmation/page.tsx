import { orderNumberSchema } from "@shelfwise/shared";
import type { Metadata } from "next";
import { Suspense } from "react";

import { CreateAccountOffer } from "@/components/shop/checkout/CreateAccountOffer";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false, follow: false },
};

async function Confirmation({
  searchParams,
}: Pick<PageProps<"/checkout/confirmation">, "searchParams">) {
  const raw = (await searchParams).order;
  const parsed = orderNumberSchema.safeParse(Array.isArray(raw) ? raw[0] : raw);
  if (!parsed.success) {
    return <p className="text-ink-muted">We couldn&apos;t find an order number in this link.</p>;
  }
  return (
    <>
      <header className="grid gap-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-success uppercase">Thank you</p>
        <h1 className="font-serif text-4xl tracking-tight">Your order is in</h1>
        <p className="text-ink-muted">
          Order number <span className="font-mono text-ink select-all">{parsed.data}</span>
        </p>
      </header>
      <CreateAccountOffer orderNumber={parsed.data} />
    </>
  );
}

/** Where the payment step sends the browser. Order details and live status are added next (4.4). */
export default function ConfirmationPage({ searchParams }: PageProps<"/checkout/confirmation">) {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8 px-4 py-12 sm:px-6">
      <Suspense fallback={null}>
        <Confirmation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
