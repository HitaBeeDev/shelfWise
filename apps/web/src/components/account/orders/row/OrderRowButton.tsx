"use client";

import type { Order, OrderSummary } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Chevron } from "../Chevron";
import { StatusMark } from "../status/StatusMark";
import { RowCovers } from "./RowCovers";

export function OrderRowButton({
  order,
  full,
  open,
  panelId,
  onToggle,
}: {
  order: OrderSummary;
  full: Order | undefined;
  open: boolean;
  panelId: string;
  onToggle: () => void;
}) {
  const t = useT();
  const format = useFormat();
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={t("archive.details", { number: order.number })}
      onClick={onToggle}
      className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink sm:grid-cols-[7.5rem_minmax(0,1fr)_11rem_7rem_1.5rem]"
    >
      <RowCovers order={full} count={order.itemCount} />
      <span className="grid min-w-0 gap-0.5">
        <span className="font-mono text-sm text-ink">{order.number}</span>
        <span className="text-sm text-ink-muted">
          {format.date(order.createdAt)} ·{" "}
          {t(order.itemCount === 1 ? "orderList.books.one" : "orderList.books.other", {
            count: order.itemCount,
          })}
        </span>
      </span>
      <span className="col-start-1 sm:col-start-auto">
        <StatusMark status={order.status} />
      </span>
      <span className="col-start-2 row-start-1 text-right text-base font-medium tabular-nums sm:col-start-auto sm:row-start-auto">
        {formatCents(order.totalCents)}
      </span>
      <Chevron
        className={cn(
          "hidden size-4 justify-self-end transition-[rotate] duration-200 ease-page motion-reduce:transition-none sm:block",
          open && "rotate-180",
        )}
      />
    </button>
  );
}
