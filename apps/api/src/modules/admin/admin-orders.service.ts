import { Injectable } from "@nestjs/common";
import type { AdminOrderListQuery, OrderSummary, Paginated } from "@shelfwise/shared";

import { addDays, berlinDayStart } from "../../common/berlin-days.js";
import { findPage } from "../../common/pagination.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { toOrderSummary } from "../orders/order-view.js";

/**
 * `updatedSince` also checks placement time, because seeded orders have no status events.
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

export function orderListWhere(query: AdminOrderListQuery): Prisma.OrderWhereInput {
  const and: Prisma.OrderWhereInput[] = [{ isDemo: false }];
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
