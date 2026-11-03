"use client";

import Link from "next/link";
import { useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Checkbox } from "@/components/ui/Checkbox";
import { Drawer } from "@/components/ui/Drawer";
import { adminOrdersHref } from "@/lib/admin-order-params";
import { ADMIN_ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/order-status";
import { routes } from "@/lib/routes";
import type { OrderFeedStatus } from "@/lib/use-order-feed";
import { cn } from "@/lib/utils";

import { type FeedItem, useOrderFeedPanel } from "./OrderFeedProvider";

const STATUS: Record<OrderFeedStatus, { label: string; dot: string }> = {
  live: { label: "Live", dot: "bg-success" },
  connecting: { label: "Connecting…", dot: "bg-warning animate-pulse motion-reduce:animate-none" },
  offline: { label: "Offline", dot: "bg-danger" },
};

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function StatusDot({ status }: { status: OrderFeedStatus }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-full", STATUS[status].dot)} />;
}

function Row({ item, onNavigate }: { item: FeedItem; onNavigate: () => void }) {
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

/** Sidebar / top-bar button with the connection dot and an unread count; opens the panel. */
export function LiveFeedButton({ compact = false }: { compact?: boolean }) {
  const feed = useOrderFeedPanel();
  const [open, setOpen] = useState(false);
  if (!feed.enabled) return null;
  const label = `Live orders, ${STATUS[feed.status].label.toLowerCase()}${feed.unread ? `, ${feed.unread} new` : ""}`;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={label}
        onClick={() => {
          setOpen(true);
          feed.markRead();
        }}
        className={cn(
          "flex items-center gap-2.5 rounded-sm text-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-ring",
          compact ? "px-2 py-1.5" : "w-full border border-line px-3 py-2",
        )}
      >
        <StatusDot status={feed.status} />
        <span className={cn(compact && "sr-only sm:not-sr-only")}>Live orders</span>
        {feed.unread > 0 && (
          <span className="ml-auto min-w-5 rounded-full bg-accent px-1.5 text-center text-xs leading-5 font-semibold text-accent-ink tabular-nums">
            {feed.unread > 99 ? "99+" : feed.unread}
          </span>
        )}
      </button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Live orders"
        footer={
          <Checkbox
            label="Sound for new orders"
            checked={feed.sound}
            onChange={(e) => feed.setSound(e.target.checked)}
          />
        }
      >
        <div className="grid gap-4">
          <p className="flex items-center gap-2 text-sm text-ink-muted" aria-live="polite">
            <StatusDot status={feed.status} />
            {feed.status === "live"
              ? "Connected. New orders and stock alerts appear here as they happen."
              : feed.status === "connecting"
                ? "Connecting to the live feed…"
                : "Not connected. Tables still work; they just won't update by themselves."}
          </p>
          {feed.items.length === 0 ? (
            <p className="rounded-md border border-dashed border-line-strong px-4 py-8 text-center text-sm text-ink-muted">
              Nothing yet since you opened the admin.
            </p>
          ) : (
            <ol className="-mx-3 grid gap-0.5" aria-label="Recent events, newest first">
              {feed.items.map((item) => (
                <Row key={item.key} item={item} onNavigate={() => setOpen(false)} />
              ))}
            </ol>
          )}
        </div>
      </Drawer>
    </>
  );
}
