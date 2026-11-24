"use client";

import {
  buildPath,
  contract,
  type OrderReturn,
  RETURN_REASON_LABEL,
  RETURN_STATUS_LABEL,
} from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { apiBlob, endpoint } from "@/lib/api";
import { formatDateTime } from "@/lib/order-status";
import { orderKeys } from "@/lib/query-keys";

const TONE: Record<OrderReturn["status"], "neutral" | "accent" | "success" | "danger"> = {
  REQUESTED: "neutral",
  APPROVED: "accent",
  RECEIVED: "accent",
  REFUND_STARTED: "accent",
  REFUNDED: "success",
  REPLACEMENT_SENT: "success",
  REJECTED: "danger",
};

/**
 * ★ The order's returns (CHECKLIST 25.9): status timeline (requested → approved → received
 * → refund started → refunded), what goes back, the refund, and the return label.
 */
export function OrderReturns({ orderNumber }: { orderNumber: string }) {
  const query = useQuery({
    queryKey: [...orderKeys.detail(orderNumber), "returns"],
    queryFn: ({ signal }) =>
      endpoint("orders.returns", { params: { number: orderNumber }, signal }),
  });
  const returns = query.data?.returns ?? [];
  if (returns.length === 0) return null;
  return (
    <section aria-labelledby="returns-heading" className="grid gap-3">
      <h2 id="returns-heading" className="font-serif text-xl">
        Returns
      </h2>
      <ul className="grid gap-3">
        {returns.map((r) => (
          <li key={r.id} className="grid gap-3 rounded-md border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm">
                <span className="font-mono">{r.number}</span> · {RETURN_REASON_LABEL[r.reason]}
              </p>
              <Badge variant={TONE[r.status]}>{RETURN_STATUS_LABEL[r.status]}</Badge>
            </div>
            <p className="text-sm text-ink-muted">
              {r.items.map((i) => `${i.quantity} × ${i.title}`).join(", ")}
              {r.resolution === "REFUND"
                ? ` · refund ${formatCents(r.refundCents)}`
                : " · replacement"}
            </p>
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
              {r.history.map((h) => (
                <li key={`${h.status}-${h.at}`}>
                  <span className="text-ink">{RETURN_STATUS_LABEL[h.status]}</span>{" "}
                  {formatDateTime(h.at)}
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

function LabelButton({ orderNumber, ret }: { orderNumber: string; ret: OrderReturn }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-1">
      <p className="text-xs text-ink-muted">
        Print the label, pack the books with it, and hand the parcel in at any DHL point within 14
        days. Postage is on us.
      </p>
      <Button
        variant="secondary"
        size="sm"
        loading={busy}
        className="justify-self-start"
        onClick={() => void download()}
      >
        Download return label (PDF)
      </Button>
    </div>
  );

  async function download() {
    setBusy(true);
    try {
      const blob = await apiBlob(
        buildPath(contract["orders.returnLabel"].path, { number: orderNumber, id: ret.id }),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Retourenschein-${ret.number}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } finally {
      setBusy(false);
    }
  }
}
