import { GiftCardWallet } from "@/components/account/GiftCardWallet";
import { T } from "@/i18n/client/T";
import { privateMetadata } from "@/i18n/server/private-metadata";

/** Private, per-user page: not prerenderable (see account/layout.tsx). */
export const instant = false;

export const generateMetadata = privateMetadata("accountPage.giftCards");

export default function GiftCardsAccountPage() {
  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-2">
        <h1 className="font-serif text-4xl tracking-tight">
          <T k="accountPage.giftCards" />
        </h1>
        <p className="max-w-2xl text-ink-muted">
          <T k="accountIntro.giftCards" />
        </p>
      </div>
      <GiftCardWallet />
    </div>
  );
}
