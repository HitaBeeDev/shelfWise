import type { Metadata } from "next";
import { Suspense } from "react";

import { GiftCardBalance } from "@/components/shop/gift-cards/GiftCardBalance";
import { GiftCardShop } from "@/components/shop/gift-cards/GiftCardShop";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Gift cards",
  description:
    "Give a Shelfwise gift card by email, on the day you choose. Check a card's balance.",
};

/** ★ Gift cards (CHECKLIST 25.8): buy one, check a balance. */
export default function GiftCardsPage() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-12 px-4 py-12 sm:px-6">
      <header className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Gift cards</h1>
        <p className="max-w-2xl text-ink-muted">
          Let them choose the book. A gift card arrives by email on the day you pick, and works on
          every book in the shop: it&apos;s a way to pay, so the fixed book prices stay as they are.
        </p>
      </header>
      {/* Reads today's date (the delivery day picker): rendered per visit, not prerendered. */}
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <GiftCardShop />
      </Suspense>
      <section aria-labelledby="balance-heading" className="grid gap-3 border-t border-line pt-8">
        <h2 id="balance-heading" className="font-serif text-2xl">
          Check a balance
        </h2>
        <GiftCardBalance />
      </section>
    </div>
  );
}
