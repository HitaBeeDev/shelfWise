import { Injectable } from "@nestjs/common";
import type { AdminKpis, OrderStatus } from "@shelfwise/shared";

import { addDays, berlinDate, berlinDayStart } from "../../common/berlin-days.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { summarySelect, toSummary } from "../products/product-summary.js";

/** Orders whose money was taken and kept: revenue. REFUNDED is money given back. */
export const REVENUE_STATUSES: OrderStatus[] = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

const DAY_MS = 86_400_000;
const SERIES_DAYS = 30;
const TOP_BOOKS = 5;

const revenueStatuses = Prisma.join(
  REVENUE_STATUSES.map((status) => Prisma.sql`${status}::order_status`),
);

/**
 * ★ `GET /admin/kpis` (the dashboard). Counted in the database, never by loading orders:
 * - Revenue and order counts: PAID and later, by the order's date. "Today" is the Berlin
 *   calendar day; 7 and 30 days are rolling windows back from now.
 * - Top books: the last 30 days by copies sold, editions that still exist.
 * - Revenue series: the last 30 Berlin days, oldest first, every day present (0 if none).
 */
@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async kpis(now = new Date()): Promise<AdminKpis> {
    const today = berlinDate(now);
    const todayStart = berlinDayStart(today);
    const last7 = new Date(now.getTime() - 7 * DAY_MS);
    const last30 = new Date(now.getTime() - 30 * DAY_MS);
    const seriesStart = berlinDayStart(addDays(today, -(SERIES_DAYS - 1)));
    const earliest = seriesStart < last30 ? seriesStart : last30;

    const [totals] = await this.prisma.$queryRaw<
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
      WHERE status IN (${revenueStatuses}) AND created_at >= ${earliest}
    `;

    const days = await this.prisma.$queryRaw<{ day: string; revenue: bigint; orders: bigint }[]>`
      SELECT to_char(created_at AT TIME ZONE 'Europe/Berlin', 'YYYY-MM-DD') AS day,
             SUM(total_cents) AS revenue, COUNT(*) AS orders
      FROM orders
      WHERE status IN (${revenueStatuses}) AND created_at >= ${seriesStart}
      GROUP BY day
    `;
    const byDay = new Map(days.map((d) => [d.day, d]));

    const top = await this.prisma.$queryRaw<
      { product_id: string; units: bigint; revenue: bigint }[]
    >`
      SELECT i.product_id, SUM(i.quantity) AS units, SUM(i.quantity * i.unit_price_cents) AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE o.status IN (${revenueStatuses}) AND o.created_at >= ${last30}
        AND i.product_id IS NOT NULL
      GROUP BY i.product_id
      ORDER BY units DESC, revenue DESC, i.product_id
      LIMIT ${TOP_BOOKS}
    `;
    const products = await this.prisma.product.findMany({
      where: { id: { in: top.map((t) => t.product_id) } },
      select: summarySelect,
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    const lowStockCount = await this.prisma.product.count({
      where: { isActive: true, stock: { lte: this.prisma.product.fields.lowStockThreshold } },
    });

    const orders30 = Number(totals!.orders_30);
    const revenue30 = Number(totals!.revenue_30);
    return {
      revenueCents: {
        today: Number(totals!.revenue_today),
        last7Days: Number(totals!.revenue_7),
        last30Days: revenue30,
      },
      orders: {
        today: Number(totals!.orders_today),
        last7Days: Number(totals!.orders_7),
        last30Days: orders30,
      },
      averageOrderValueCents: orders30 ? Math.round(revenue30 / orders30) : 0,
      lowStockCount,
      topBooks: top.flatMap((t) => {
        const product = productById.get(t.product_id);
        return product
          ? [
              {
                product: toSummary(product),
                unitsSold: Number(t.units),
                revenueCents: Number(t.revenue),
              },
            ]
          : [];
      }),
      revenueSeries: Array.from({ length: SERIES_DAYS }, (_, i) => {
        const date = addDays(today, i - (SERIES_DAYS - 1));
        const day = byDay.get(date);
        return {
          date,
          revenueCents: Number(day?.revenue ?? 0),
          orders: Number(day?.orders ?? 0),
        };
      }),
    };
  }
}
