"use client";

import { useState } from "react";

import { Checkbox } from "@/components/ui/Checkbox";
import { Drawer } from "@/components/ui/Drawer";
import { cn } from "@/lib/utils";

import { useOrderFeedPanel } from "../OrderFeedProvider/use-order-feed-panel";
import { STATUS } from "./LiveFeed.constants";
import { Row } from "./Row";
import { StatusDot } from "./StatusDot";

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
          compact
            ? "min-h-9 min-w-9 justify-center px-2 py-1.5"
            : "w-full border border-line px-3 py-2",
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
