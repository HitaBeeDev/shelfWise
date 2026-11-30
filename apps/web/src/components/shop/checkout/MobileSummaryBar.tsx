"use client";

import { type ReactNode, useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/**
 * ★ Checkout on phones and tablets: the order summary sits in a sidebar from `lg`, and
 * would otherwise come after the whole form. Instead a bar at the top says what the order
 * costs and opens the full summary (promo codes and gift cards included) in place.
 * The summary is mounted only while open; the sidebar copy is hidden below `lg`.
 */
export function MobileSummaryBar({
  dueCents,
  children,
}: {
  /** What will be charged: the total, less any gift cards. */
  dueCents: number;
  /** The summary itself. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const t = useT();

  return (
    <div className="grid gap-3 lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-4 py-3 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-accent">
          {t(open ? "orderSummary.hide" : "orderSummary.show")}
          <svg
            aria-hidden
            viewBox="0 0 12 12"
            className={cn(
              "size-3 transition-transform duration-150 ease-emphasis motion-reduce:transition-none",
              open && "rotate-180",
            )}
          >
            <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </span>
        <span className="font-serif text-lg font-semibold text-ink tabular-nums">
          {formatCents(dueCents)}
        </span>
      </button>
      <div id={panelId} hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}
