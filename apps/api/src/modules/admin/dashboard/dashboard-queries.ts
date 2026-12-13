import type { AdminKpis } from "@shelfwise/shared";

import type { PrismaService } from "../../../prisma/prisma.service.js";
import { PURCHASED_STATUSES_SQL as revenueStatuses } from "../../orders/purchased-statuses.js";
import { summaryMap } from "../../products/product-summary.js";

type Db = Pick<PrismaService, "$queryRaw" | "product">;

const TOP_BOOKS = 5;

/** Paid revenue and order counts since each window start, in one pass over the orders. */
export async function revenueTotals(
  db: Db,
  since: { todayStart: Date; last7: Date; last30: Date; earliest: Date },
) {
  const { todayStart, last7, last30, earliest } = since;
  const [totals] = await db.$queryRaw<
    {
      revenue_today: bigint;
      revenue_7: bigint;
      revenue_30: bigint;
      orders_today: bigint;
      orders_7: bigint;
      orders_30: bigint;
    }[]
  >`
    SELECT
      COALESCE(SUM(total_cents) FILTER (WHERE created_at >= ${todayStart}), 0) AS revenue_today,
      COALESCE(SUM(total_cents) FILTER (WHERE created_at >= ${last7}), 0) AS revenue_7,
      COALESCE(SUM(total_cents) FILTER (WHERE created_at >= ${last30}), 0) AS revenue_30,
      COUNT(*) FILTER (WHERE created_at >= ${todayStart}) AS orders_today,
      COUNT(*) FILTER (WHERE created_at >= ${last7}) AS orders_7,
      COUNT(*) FILTER (WHERE created_at >= ${last30}) AS orders_30
    FROM orders
    WHERE NOT is_demo AND status IN (${revenueStatuses}) AND created_at >= ${earliest}
  `;
  return totals!;
}

/** Revenue and orders per Berlin day since `start`; days without orders are missing. */
export async function revenueByDay(db: Db, start: Date) {
  const days = await db.$queryRaw<{ day: string; revenue: bigint; orders: bigint }[]>`
    SELECT to_char(created_at AT TIME ZONE 'Europe/Berlin', 'YYYY-MM-DD') AS day,
           SUM(total_cents) AS revenue, COUNT(*) AS orders
    FROM orders
    WHERE NOT is_demo AND status IN (${revenueStatuses}) AND created_at >= ${start}
    GROUP BY day
  `;
  return new Map(days.map((d) => [d.day, d]));
}

/** The best sellers by units since `since`, with their cards. */
export async function topBooks(db: Db, since: Date): Promise<AdminKpis["topBooks"]> {
  const top = await db.$queryRaw<{ product_id: string; units: bigint; revenue: bigint }[]>`
    SELECT i.product_id, SUM(i.quantity) AS units, SUM(i.quantity * i.unit_price_cents) AS revenue
    FROM order_items i JOIN orders o ON o.id = i.order_id
    WHERE NOT o.is_demo AND o.status IN (${revenueStatuses}) AND o.created_at >= ${since}
      AND i.product_id IS NOT NULL
    GROUP BY i.product_id
    ORDER BY units DESC, revenue DESC, i.product_id
    LIMIT ${TOP_BOOKS}
  `;
  const cards = await summaryMap(
    db,
    top.map((t) => t.product_id),
  );
  return top.flatMap((t) => {
    const product = cards.get(t.product_id);
    return product
      ? [{ product, unitsSold: Number(t.units), revenueCents: Number(t.revenue) }]
      : [];
  });
}
