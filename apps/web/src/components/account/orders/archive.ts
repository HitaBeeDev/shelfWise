import type { OrderStatus } from "@shelfwise/shared";

/*
 * ★ The order archive's pure rules: how each status reads (a small mark, never colour
 * alone), how a page of orders is grouped, and how a date range is named.
 */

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

/** Statuses about the (simulated) parcel: the label says so, no real parcel moves. */
export const SIMULATED_FULFILMENT: readonly OrderStatus[] = ["FULFILLED", "SHIPPED", "DELIVERED"];

/** "2026-12": the month an order was placed, in the shop's time zone (Berlin). */
export function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }).slice(0, 7);
}

/**
 * A page of orders (newest first) grouped by the month they were placed, keeping the
 * order within each month and the months in the order they appear.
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
 * The date filter's name: "Any date", "From 4 Dec 2026", "Until 7 Dec 2026" or
 * "4 Dec 2026 – 7 Dec 2026". `format` turns a YYYY-MM-DD day into the page's short date.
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
