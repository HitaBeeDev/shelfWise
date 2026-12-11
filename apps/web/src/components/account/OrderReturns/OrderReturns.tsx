"use client";

import { type OrderReturn } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { LabelButton } from "./LabelButton";

export const TONE: Record<OrderReturn["status"], "neutral" | "accent" | "success" | "danger"> = {
  REQUESTED: "neutral",
  APPROVED: "accent",
  RECEIVED: "accent",
  REFUND_STARTED: "accent",
  REFUNDED: "success",
  REPLACEMENT_SENT: "success",
  REJECTED: "danger",
};

export function OrderReturns({ orderNumber }: { orderNumber: string }) {
  const query = useQuery({
    queryKey: [...orderKeys.detail(orderNumber), "returns"],
    queryFn: ({ signal }) =>
      endpoint("orders.returns", { params: { number: orderNumber }, signal }),
  });
  const returns = query.data?.returns ?? [];
  const t = useT();
  const format = useFormat();
  if (returns.length === 0) return null;
  return (
    <section aria-labelledby="returns-heading" className="grid gap-3">
      <h2 id="returns-heading" className="font-serif text-xl">
        {t("returns.title")}
      </h2>
      <ul className="grid gap-3">
        {returns.map((r) => (
          <li key={r.id} className="grid gap-3 rounded-md border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                <span className="font-mono">{r.number}</span> · {t(`returnReason.${r.reason}`)}
              </p>
              <Badge variant={TONE[r.status]}>{t(`returnStatus.${r.status}`)}</Badge>
            </div>
            <p className="text-sm text-ink-muted">
              {r.items.map((i) => `${i.quantity} × ${i.title}`).join(", ")}
              {r.resolution === "REFUND"
                ? t("returns.refund", { amount: formatCents(r.refundCents) })
                : t("returns.replacement")}
            </p>
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
              {r.history.map((h) => (
                <li key={`${h.status}-${h.at}`}>
                  <span className="text-ink">{t(`returnStatus.${h.status}`)}</span>{" "}
                  {format.dateTime(h.at)}
                </li>
              ))}
            </ol>
            {r.needsLabel && r.status !== "REJECTED" && (
              <LabelButton orderNumber={orderNumber} ret={r} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
