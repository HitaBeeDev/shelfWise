"use client";

import { deliveryEstimate } from "@shelfwise/shared";

import { formatDayRange } from "@/components/shop/book/DeliveryEstimate";
import { useCurrentMinute } from "@/lib/use-current-minute";

const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });

/**
 * One short line for a result card, standard shipping: "Ships today · arrives Fri 20 –
 * Tue 24 Nov", or "Ships Mon · …" after the cutoff or at the weekend. The same rule as the
 * book page (`deliveryEstimate`, packages/shared). Pure, for tests.
 */
export function resultDeliveryLine(now: Date): string {
  const { dispatchToday, dispatchDate, earliest, latest } = deliveryEstimate(now, "STANDARD");
  const ships = dispatchToday ? "today" : weekday.format(new Date(`${dispatchDate}T12:00:00Z`));
  return `Ships ${ships} · arrives ${formatDayRange(earliest, latest)}`;
}

/**
 * ★ Expected dispatch and delivery on a search result (CHECKLIST 25.3). Search only lists
 * books in stock, so every result gets one. Worked out in the browser, like the book
 * page's estimate: the results page is cached and "now" moves.
 */
export function ResultDelivery({ stock }: { stock: number }) {
  const minute = useCurrentMinute();
  if (stock <= 0) return null;
  // A line's height before hydration too, so the cards don't jump.
  if (minute === null) return <p aria-hidden className="h-4" />;
  return <p className="text-xs text-ink-muted">{resultDeliveryLine(new Date(minute))}</p>;
}
