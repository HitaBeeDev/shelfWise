"use client";

import { type OrderReturn, RETURN_REASON_LABEL, RETURN_STATUS_LABEL } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/order-status/format-date-time";

import { ReturnActions } from "./ReturnActions";
import type { useUpdateReturn } from "./use-update-return";

export function ReturnCard({
  r,
  update,
}: {
  r: OrderReturn;
  update: ReturnType<typeof useUpdateReturn>;
}) {
  return (
    <li className="grid gap-2 rounded-md border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="font-mono">{r.number}</span> · order{" "}
          <span className="font-mono">{r.orderNumber}</span> · {RETURN_REASON_LABEL[r.reason]}
        </p>
        <Badge variant="accent">{RETURN_STATUS_LABEL[r.status]}</Badge>
      </div>
      <p className="text-sm text-ink-muted">
        {r.items.map((i) => `${i.quantity} × ${i.title}`).join(", ")} ·{" "}
        {r.resolution === "REFUND" ? `refund ${formatCents(r.refundCents)}` : "replacement"} ·{" "}
        {r.photoCount} photo
        {r.photoCount === 1 ? "" : "s"} · {formatDateTime(r.createdAt)}
      </p>
      {r.description && <p className="text-sm">“{r.description}”</p>}
      <ReturnActions r={r} update={update} />
    </li>
  );
}
