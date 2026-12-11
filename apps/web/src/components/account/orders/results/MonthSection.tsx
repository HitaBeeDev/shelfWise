"use client";

import type { OrderSummary } from "@shelfwise/shared";

import { OrderRow } from "../row/OrderRow";
import { useMonthName } from "./useMonthName";

export function MonthSection({ month, orders }: { month: string; orders: OrderSummary[] }) {
  const monthName = useMonthName();
  return (
    <section aria-labelledby={`month-${month}`} className="grid">
      <h3
        id={`month-${month}`}
        className="border-b border-ink pb-1.5 text-[0.6875rem] font-semibold tracking-[0.1em] uppercase"
      >
        {monthName(month)}
      </h3>
      <ul className="grid">
        {orders.map((order) => (
          <li key={order.id} className="border-b border-line">
            <OrderRow order={order} />
          </li>
        ))}
      </ul>
    </section>
  );
}
