"use client";

import type { GiftCardDesign } from "@shelfwise/shared";
import { type CSSProperties } from "react";

import { Wordmark } from "@/components/shop/nav/Wordmark";
import { useT } from "@/i18n/client/use-t";

import { STUDIO } from "../designs";
import { CardFoot } from "./CardFoot";
import { GIFT_CARD_ART_CSS } from "./gift-card-art-css";
import { Headline } from "./Headline";
import { Swap } from "./Swap";

/**
 * Drawn the same as in its email. Sized with container units, so it reads the same at any
 * size. Emails are never on it.
 */
export function GiftCardArt({
  design,
  amountCents,
  recipientName,
  senderName,
  rollKey = 0,
}: {
  design: GiftCardDesign;
  amountCents: number;
  recipientName: string;
  senderName: string;
  rollKey?: number;
}) {
  const t = useT();
  const d = STUDIO[design];
  return (
    <div className="@container w-full">
      <style href="gift-card-art" precedence="default">
        {GIFT_CARD_ART_CSS}
      </style>
      <div
        aria-hidden
        data-gc-art=""
        style={{ backgroundColor: d.card, color: d.text, "--gc-dot": d.dot } as CSSProperties}
        className="grid aspect-[5/3] grid-rows-[auto_1fr_auto] p-[6cqi] shadow-[0_24px_48px_-28px_rgb(0_0_0/0.55)]"
      >
        <div className="flex items-baseline justify-between gap-4">
          <Wordmark className="text-[6cqi] [&>span:last-child]:bg-(--gc-dot)! [&>span:last-child]:transition-colors [&>span:last-child]:duration-300" />
          <span className="text-[2.3cqi] font-medium tracking-[0.2em] uppercase opacity-80">
            {t("giftPreview.label")}
          </span>
        </div>
        <p className="self-center pt-[2cqi] leading-[0.92] tracking-[-0.035em]">
          <Swap
            swapKey={design}
            value={design}
            render={(name) => <Headline design={name as GiftCardDesign} />}
            out="data-gc-out"
            inAttr="data-gc-head-in"
            className="w-full"
          />
        </p>
        <CardFoot
          amountCents={amountCents}
          recipientName={recipientName}
          senderName={senderName}
          rollKey={rollKey}
        />
      </div>
    </div>
  );
}
