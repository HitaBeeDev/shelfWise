"use client";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";

import { Swap } from "./Swap";

interface CardFootProps {
  amountCents: number;
  recipientName: string;
  senderName: string;
  rollKey: number;
}

export function CardFoot({ amountCents, recipientName, senderName, rollKey }: CardFootProps) {
  const t = useT();
  const valid = Number.isFinite(amountCents) && amountCents > 0;
  const to = recipientName.trim();
  const from = senderName.trim();
  return (
    <div className="flex items-end justify-between gap-[4cqi] border-t border-current/30 pt-[3cqi]">
      <div className="grid min-w-0 gap-[0.6cqi] text-[3.3cqi] leading-snug font-medium">
        <p className={to ? "truncate" : "truncate opacity-60"}>
          {t("giftPreview.for", { name: to || t("giftPreview.someone") })}
        </p>
        <p className={from ? "truncate opacity-85" : "truncate opacity-60"}>
          {t("giftPreview.from", { name: from || t("giftPreview.you") })}
        </p>
      </div>
      <p className="shrink-0 overflow-hidden text-[6.4cqi] leading-none font-medium tracking-[-0.02em] tabular-nums">
        <Swap
          swapKey={rollKey}
          value={valid ? formatCents(amountCents) : "—"}
          out="data-gc-out"
          inAttr="data-gc-in"
          className="justify-items-end"
        />
      </p>
    </div>
  );
}
