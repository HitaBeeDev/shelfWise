"use client";

import type { OrderSummary } from "@shelfwise/shared";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { orderKeys } from "@/lib/query-keys/account-keys";

import { OrderPanel } from "./OrderPanel";
import { OrderRowButton } from "./OrderRowButton";
import { RowPanelFrame } from "./RowPanelFrame";

/**
 * CSS transitions rather than keyframes, so opening can be reversed mid-way. The full
 * order is fetched as the row appears (the order page's query), so opening is instant.
 */
export function OrderRow({ order }: { order: OrderSummary }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const detail = useQuery({
    queryKey: orderKeys.detail(order.number),
    queryFn: ({ signal }) => endpoint("orders.get", { params: { number: order.number }, signal }),
    staleTime: 60_000,
  });

  return (
    <div className="group/order">
      <OrderRowButton
        order={order}
        full={detail.data}
        open={open}
        panelId={panelId}
        onToggle={() => setOpen((o) => !o)}
      />
      <RowPanelFrame
        id={panelId}
        label={t("archive.details", { number: order.number })}
        open={open}
      >
        <OrderPanel
          summary={order}
          order={detail.data}
          failed={detail.isError}
          onRetry={() => void detail.refetch()}
        />
      </RowPanelFrame>
    </div>
  );
}
