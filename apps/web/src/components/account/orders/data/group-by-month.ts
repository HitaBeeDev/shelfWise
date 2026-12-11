import { monthKey } from "./month-key";

/** Expects newest-first orders and keeps their order within each month. */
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
