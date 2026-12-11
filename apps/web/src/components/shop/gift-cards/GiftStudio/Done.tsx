"use client";

import { type GiftCardPurchaseResponse } from "@shelfwise/shared";
import { useEffect, useRef } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Link } from "@/i18n/client/Link";
import { useFormat } from "@/i18n/client/use-format";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { GiftCardArt } from "../GiftCardPreview/GiftCardArt";
import { Details } from "./GiftStudio.types";

/**
 * Only after a successful payment. The code is shown once.
 */
export function Done({
  card,
  details,
  onAnother,
}: {
  card: NonNullable<GiftCardPurchaseResponse["card"]>;
  details: Details;
  onAnother: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const localize = useLocalizeMessage();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <div
      aria-live="polite"
      className="grid flex-1 content-center gap-x-12 gap-y-8 py-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-center"
    >
      <div data-st-settle="" className="w-full max-w-[34rem] justify-self-center lg:order-2">
        <GiftCardArt
          design={card.design}
          amountCents={card.amountCents}
          recipientName={details.recipientName}
          senderName={details.senderName}
        />
      </div>
      <div className="grid content-start gap-5">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-[clamp(2.5rem,min(1.2rem+3.6vw,9dvh),4.75rem)] leading-[0.92] tracking-[-0.035em] outline-none"
        >
          <span className="block font-black uppercase">{t("giftStudio.doneHeavy")}</span>
          <em className="block pr-[0.1em] font-editorial text-[1.1em] font-normal italic">
            {t("giftStudio.doneItalic")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        <p className="max-w-[46ch] text-[0.9375rem]">
          {t("giftShop.receipt", {
            amount: formatCents(card.amountCents),
            method: localize(card.paymentLabel),
            email: card.recipientEmail,
            date: format.date(`${card.deliverOn}T12:00:00Z`),
          })}
        </p>
        <div className="grid max-w-md gap-1 bg-paper p-4 text-ink">
          <p className="text-xs text-ink-muted">{t("giftShop.codeNote")}</p>
          <p className="font-mono text-2xl tracking-wider select-all">{card.code}</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onAnother}
            className="h-12 border border-current px-5 text-[0.8125rem] font-medium tracking-[0.06em] uppercase transition-[background-color,color] duration-[180ms] ease-page hover:bg-(--st-fg) hover:text-(--st-bg) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          >
            {t("giftShop.another")}
          </button>
          <Link
            href={routes.books()}
            className="text-sm underline decoration-current/35 underline-offset-4 hover:decoration-current"
          >
            {t("giftShop.find")}
          </Link>
        </div>
      </div>
    </div>
  );
}
