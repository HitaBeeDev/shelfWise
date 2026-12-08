import type { OrderStatus } from "@shelfwise/shared";

/** Success (green), pending (amber), in progress (ink), inactive (grey), failed (red). */
export type StatusTone = "done" | "pending" | "moving" | "inactive" | "failed";

export const STATUS_TONE: Record<OrderStatus, StatusTone> = {
  PENDING: "pending",
  AUTHORIZED: "pending",
  PAID: "moving",
  FULFILLED: "moving",
  SHIPPED: "moving",
  DELIVERED: "done",
  CANCELLED: "failed",
  EXPIRED: "inactive",
  REFUNDED: "inactive",
};

/** No real parcel moves; the label says so. */
export const SIMULATED_FULFILMENT: readonly OrderStatus[] = ["FULFILLED", "SHIPPED", "DELIVERED"];

/** In the shop's time zone (Berlin). */
export function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }).slice(0, 7);
}

/**
 */
export function groupByMonth<T extends { createdAt: string }>(
  orders: readonly T[],
): { month: string; orders: T[] }[] {
  const groups: { month: string; orders: T[] }[] = [];
  for (const order of orders) {
    const month = monthKey(order.createdAt);
    const last = groups.at(-1);
    if (last?.month === month) last.orders.push(order);
    else groups.push({ month, orders: [order] });
  }
  return groups;
}

/**
 * "Any date", "From 4 Dec 2026", "Until 7 Dec 2026" or "4 Dec 2026 – 7 Dec 2026".
 */
export function rangeLabel(
  from: string | undefined,
  to: string | undefined,
  format: (day: string) => string,
  words: { any: string; from: string; until: string },
): string {
  if (from && to) return `${format(from)} – ${format(to)}`;
  if (from) return `${words.from} ${format(from)}`;
  if (to) return `${words.until} ${format(to)}`;
  return words.any;
}
