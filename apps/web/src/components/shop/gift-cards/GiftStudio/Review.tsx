"use client";

import { type ReactNode } from "react";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";

import { STUDIO } from "../designs";
import { Details, Stage } from "./GiftStudio.types";

export function Review({
  details,
  deliveryLine,
  onEdit,
}: {
  details: Details;
  deliveryLine: string;
  onEdit?: (stage: Stage) => void;
}) {
  const t = useT();
  const rows: { label: MessageKey; value: ReactNode; stage?: Stage }[] = [
    { label: "giftStudio.designLegend", value: t(STUDIO[details.design].name), stage: 1 },
    { label: "giftShop.cardValue", value: formatCents(details.amountCents), stage: 1 },
    {
      label: "giftStudio.to",
      value: `${details.recipientName} · ${details.recipientEmail}`,
      stage: 2,
    },
    {
      label: "giftStudio.from",
      value: `${details.senderName} · ${details.purchaserEmail}`,
      stage: 2,
    },
    {
      label: "giftStudio.messageRow",
      value: details.message.trim() ? (
        <span className="font-editorial text-[1.0625rem] italic">“{details.message.trim()}”</span>
      ) : (
        <span className="opacity-70">{t("giftStudio.none")}</span>
      ),
      stage: 2,
    },
    { label: "giftStudio.delivery", value: deliveryLine, stage: 3 },
  ];
  return (
    <section aria-label={t("giftStudio.review")}>
      <h3 className="border-b border-current pb-2 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
        {t("giftStudio.review")}
      </h3>
      <dl className="text-sm">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-current/20 py-2.5"
          >
            <dt className="opacity-75">{t(row.label)}</dt>
            <dd className="min-w-0 break-words">{row.value}</dd>
            <dd>
              {onEdit && row.stage && row.stage !== 3 && (
                <button
                  type="button"
                  onClick={() => onEdit(row.stage!)}
                  className="text-xs underline decoration-current/35 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  {t("giftStudio.edit")}
                </button>
              )}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 pt-3">
          <dt className="font-medium">{t("giftShop.total")}</dt>
          <dd className="text-lg font-medium tabular-nums">{formatCents(details.amountCents)}</dd>
        </div>
      </dl>
    </section>
  );
}
