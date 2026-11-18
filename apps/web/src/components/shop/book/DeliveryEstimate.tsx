"use client";

import { deliveryEstimate, DISPATCH_CUTOFF_HOUR } from "@shelfwise/shared";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { routes } from "@/lib/routes";

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});
const dayOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
});

/** `YYYY-MM-DD` → "Thu 19 Nov" (the estimate's days are already Berlin days). */
const at = (date: string) => new Date(`${date}T12:00:00Z`);

/** "Thu 19 Nov", "Fri 20 – Tue 24 Nov", or "Mon 30 Nov – Wed 2 Dec". */
export function formatDayRange(earliest: string, latest: string): string {
  if (earliest === latest) return dayFormat.format(at(earliest));
  const sameMonth = earliest.slice(0, 7) === latest.slice(0, 7);
  const start = (sameMonth ? dayOnly : dayFormat).format(at(earliest));
  return `${start} – ${dayFormat.format(at(latest))}`;
}

/** The words shown for an order placed at `now`. Pure, for tests. */
export function deliveryLines(now: Date) {
  const standard = deliveryEstimate(now, "STANDARD");
  const express = deliveryEstimate(now, "EXPRESS");
  return {
    order: standard.dispatchToday ? `Order by ${DISPATCH_CUTOFF_HOUR}:00 today` : "Order today",
    standard: formatDayRange(standard.earliest, standard.latest),
    express: formatDayRange(express.earliest, express.latest),
  };
}

// The page is cached, so the date can't come from the server render: the browser works it
// out after hydration and again each minute (the cutoff passes, midnight comes).
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 30_000);
  return () => clearInterval(timer);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
const noMinute = () => null;

/**
 * "Order by 14:00 today, arrives Fri 20 – Tue 24 Nov" for the edition on the page. Each
 * format is its own page, so switching format shows that edition's estimate, or none when
 * it's sold out.
 */
export function DeliveryEstimate({ stock }: { stock: number }) {
  const minute = useSyncExternalStore(subscribe, currentMinute, noMinute);
  if (stock === 0) return null;

  // Same height before and after hydration, so nothing below jumps.
  if (minute === null) return <div aria-hidden className="h-10" />;

  const lines = deliveryLines(new Date(minute * 60_000));
  return (
    <div className="grid min-h-10 content-center text-sm text-pretty">
      <p className="text-ink">
        {lines.order}, arrives <strong className="font-semibold">{lines.standard}</strong>
      </p>
      <p className="text-ink-muted">
        Express: {lines.express} ·{" "}
        <Link
          href={routes.shipping()}
          className="underline decoration-line-strong underline-offset-2 hover:text-ink hover:decoration-current"
        >
          Shipping options
        </Link>
      </p>
    </div>
  );
}
