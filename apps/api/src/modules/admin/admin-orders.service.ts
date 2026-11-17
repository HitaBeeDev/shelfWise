import { Injectable } from "@nestjs/common";
import type { AdminOrderListQuery, OrderSummary, Paginated } from "@shelfwise/shared";

import { addDays, berlinDayStart } from "../../common/berlin-days.js";
import { findPage } from "../../common/pagination.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { toOrderSummary } from "../orders/order-view.js";

/**
 * ★ `GET /admin/orders`: every order, newest first, with the table's filters.
 * - `from` / `to`: Berlin calendar days, both inclusive.
 * - `q`: part of the order number or the customer's email, any case.
 * - `updatedSince` (the live feed's catch-up after a reconnect): orders placed after
 *   that moment, or moved to another status after it (a status event). Seeded orders
 *   have no events, so placement is checked too.
 */
@Injectable()
export class AdminOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: AdminOrderListQuery): Promise<Paginated<OrderSummary>> {
    const where = orderListWhere(query);
    const page = await findPage(query, {
      count: () => this.prisma.order.count({ where }),
      fetch: (window) =>
        this.prisma.order.findMany({
          where,
          select: {
            id: true,
            number: true,
            status: true,
            email: true,
            totalCents: true,
            createdAt: true,
            items: { select: { quantity: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...window,
        }),
    });
    return { items: page.items.map(toOrderSummary), pageInfo: page.pageInfo };
  }
}

/** The list's filters as a Prisma `where` (pure; exported for tests). */
export function orderListWhere(query: AdminOrderListQuery): Prisma.OrderWhereInput {
  const and: Prisma.OrderWhereInput[] = [];
  if (query.status) and.push({ status: query.status });
  if (query.from) and.push({ createdAt: { gte: berlinDayStart(query.from) } });
  if (query.to) and.push({ createdAt: { lt: berlinDayStart(addDays(query.to, 1)) } });
  if (query.q) {
    and.push({
      OR: [
        { number: { contains: query.q, mode: "insensitive" } },
        { email: { contains: query.q, mode: "insensitive" } },
      ],
    });
  }
  if (query.updatedSince) {
    const since = new Date(query.updatedSince);
    and.push({
      OR: [{ createdAt: { gt: since } }, { statusEvents: { some: { at: { gt: since } } } }],
    });
  }
  return { AND: and };
}
