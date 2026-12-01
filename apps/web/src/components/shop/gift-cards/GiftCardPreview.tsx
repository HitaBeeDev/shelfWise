"use client";

import { formatCents } from "@/components/shop/PriceTag";
import { useFormat, useT } from "@/i18n/client";

/**
 * ★ The gift card as it will arrive, updated as the form is filled in (CHECKLIST §4.12):
 * the value, who it's for, the message and who it's from, and the day it's sent. Empty
 * fields show what goes there, in a lighter tone, so the card is never blank.
 */
export function GiftCardPreview({
  amountCents,
  recipientName,
  senderName,
  message,
  deliverOn,
  today,
}: {
  amountCents: number;
  recipientName: string;
  senderName: string;
  message: string;
  deliverOn: string;
  today: string;
}) {
  const t = useT();
  const format = useFormat();
  const valid = Number.isFinite(amountCents) && amountCents > 0;
  return (
    <figure className="grid gap-2" aria-labelledby="gift-preview-caption">
      <div
        aria-hidden
        className="relative grid aspect-[8/5] content-between overflow-hidden rounded-lg bg-accent p-5 text-accent-ink shadow-md"
      >
        <span className="absolute -top-10 -right-10 size-36 rounded-full bg-accent-ink/10" />
        <div className="relative flex items-baseline justify-between gap-3">
          <span className="font-serif text-lg">Shelfwise</span>
          <span className="text-xs tracking-[0.2em] uppercase opacity-80">
            {t("giftPreview.label")}
          </span>
        </div>
        <p className="relative font-serif text-4xl font-semibold tabular-nums">
          {valid ? formatCents(amountCents) : "—"}
        </p>
        <div className="relative grid gap-1 text-sm">
          <p className={recipientName ? undefined : "opacity-60"}>
            {t("giftPreview.for", { name: recipientName.trim() || t("giftPreview.someone") })}
          </p>
          {message.trim() && <p className="line-clamp-2 italic">“{message.trim()}”</p>}
          <p className={senderName ? "opacity-90" : "opacity-60"}>
            {t("giftPreview.from", { name: senderName.trim() || t("giftPreview.you") })}
          </p>
        </div>
      </div>
      <figcaption id="gift-preview-caption" className="text-xs text-ink-muted">
        {deliverOn === today
          ? t("giftPreview.sentNow")
          : t("giftPreview.sentOn", { date: format.date(`${deliverOn}T12:00:00Z`) })}
      </figcaption>
    </figure>
  );
}
