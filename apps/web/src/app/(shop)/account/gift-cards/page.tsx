import type { Metadata } from "next";

import { GiftCardWallet } from "@/components/account/GiftCardWallet";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const metadata: Metadata = {
  title: "Gift cards & credit",
  robots: { index: false, follow: false },
};

export default function GiftCardsAccountPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">Gift cards &amp; credit</h1>
        <p className="max-w-2xl text-ink-muted">
          Gift cards you added to your account, and the store credit they add up to.
        </p>
      </div>
      <GiftCardWallet />
    </div>
  );
}
