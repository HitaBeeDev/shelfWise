"use client";

import { type ReactNode, useId, useState } from "react";

import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { Money } from "./OrderSummary";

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
        className="flex items-center justify-between gap-4 border-y border-ink py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="flex items-center gap-2 text-sm text-ink">
          {t(open ? "orderSummary.hide" : "orderSummary.show")}
          <svg
            aria-hidden
            viewBox="0 0 12 12"
            className={cn(
              "size-3 transition-transform duration-180 ease-page motion-reduce:transition-none",
              open && "rotate-180",
            )}
          >
            <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </span>
        <span className="text-xl font-medium tracking-[-0.02em] text-ink tabular-nums">
          <Money cents={dueCents} />
        </span>
      </button>
      <div id={panelId} hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}
