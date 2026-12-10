import { Injectable } from "@nestjs/common";
import type { AdminKpis } from "@shelfwise/shared";

import { addDays, berlinDate, berlinDayStart } from "../../common/berlin-days.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { revenueByDay, revenueTotals, topBooks } from "./dashboard/dashboard-queries.js";

const DAY_MS = 86_400_000;
const SERIES_DAYS = 30;

/**
 * Counted in the database, never by loading orders. "Today" is the Berlin day; 7 and 30
 * days are rolling windows.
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

    const totals = await revenueTotals(this.prisma, { todayStart, last7, last30, earliest });
    const byDay = await revenueByDay(this.prisma, seriesStart);
    const best = await topBooks(this.prisma, last30);
    const lowStockCount = await this.prisma.product.count({
      where: { isActive: true, stock: { lte: this.prisma.product.fields.lowStockThreshold } },
    });

    const orders30 = Number(totals.orders_30);
    const revenue30 = Number(totals.revenue_30);
    return {
      revenueCents: {
        today: Number(totals.revenue_today),
        last7Days: Number(totals.revenue_7),
        last30Days: revenue30,
      },
      orders: {
        today: Number(totals.orders_today),
        last7Days: Number(totals.orders_7),
        last30Days: orders30,
      },
      averageOrderValueCents: orders30 ? Math.round(revenue30 / orders30) : 0,
      lowStockCount,
      topBooks: best,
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
