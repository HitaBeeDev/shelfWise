"use client";

import Link from "next/link";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Badge } from "@/components/ui/Badge";
import { adminOrdersHref } from "@/lib/admin-order-params/admin-orders-href";
import {
  ADMIN_ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
} from "@/lib/order-status/order-status.constants";
import { routes } from "@/lib/routes";

import { type FeedItem } from "../OrderFeedProvider/OrderFeedProvider.types";

export const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function Row({ item, onNavigate }: { item: FeedItem; onNavigate: () => void }) {
  const when = (
    <time dateTime={item.at} className="text-xs text-ink-muted tabular-nums">
      {time.format(new Date(item.at))}
    </time>
  );
  if (item.kind === "stock") {
    return (
      <li>
        <Link
          href={routes.admin.inventory({ lowOnly: true })}
          onClick={onNavigate}
          className="grid gap-1 rounded-sm px-3 py-2.5 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="flex items-center justify-between gap-3">
            <Badge variant={item.stock === 0 ? "danger" : "warning"}>
              {item.stock === 0 ? "Sold out" : "Low stock"}
            </Badge>
            {when}
          </span>
          <span className="truncate text-sm text-ink">{item.title}</span>
          <span className="text-xs text-ink-muted">
            {item.stock} left · alert at {item.threshold}
          </span>
        </Link>
      </li>
    );
  }
  return (
    <li>
      <Link
        href={adminOrdersHref(new URLSearchParams(), { order: item.orderId })}
        onClick={onNavigate}
        className="grid gap-1 rounded-sm px-3 py-2.5 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex items-center justify-between gap-3">
          <Badge variant={ORDER_STATUS_TONE[item.status]}>
            {ADMIN_ORDER_STATUS_LABEL[item.status]}
          </Badge>
          {when}
        </span>
        <span className="flex items-baseline justify-between gap-3">
          <span className="font-mono text-sm text-ink">{item.number}</span>
          <span className="text-sm font-medium tabular-nums">{formatCents(item.totalCents)}</span>
        </span>
        <span className="text-xs text-ink-muted">
          {item.itemCount} {item.itemCount === 1 ? "book" : "books"}
        </span>
      </Link>
    </li>
  );
}
