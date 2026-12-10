import { Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import {
  type Order,
  type OrderListQueryInput,
  type OrderListResponse,
  orderNumberSchema,
  type PageQuery,
} from "@shelfwise/shared";

import { findPage } from "../../common/pagination.js";
import type { RequestUser } from "../../common/request-user.js";
import { isUuid } from "../../common/uuid.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { orderFilters } from "./order-filters.js";
import { ORDER_SELECT } from "./order-select.js";
import { toOrder, toOrderSummary } from "./order-view.js";

const NOT_FOUND = "No order with that number.";
const SIGN_IN = "Sign in to see your orders.";

/**
 * Ownership is the order's `userId`, not the email: anyone can type an email at checkout,
 * so a guest order stays out of an account with the same address. Non-owners get a 404,
 * not a 403, which would confirm which order numbers are real.
 */
@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /** `id` breaks ties so pages never repeat or skip a row. */
  async list(
    user: RequestUser | null,
    query: PageQuery & Omit<OrderListQueryInput, "page" | "limit">,
  ): Promise<OrderListResponse> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const where = { userId: user.id, ...orderFilters(query) } satisfies Prisma.OrderWhereInput;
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

  async get(user: RequestUser | null, number: string): Promise<Order> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    if (!orderNumberSchema.safeParse(number).success) throw new NotFoundException(NOT_FOUND);
    const row = await this.prisma.order.findUnique({ where: { number }, select: ORDER_SELECT });
    if (!row || (row.userId !== user.id && user.role !== "ADMIN")) {
      throw new NotFoundException(NOT_FOUND);
    }
    return toOrder(row);
  }

  /** Admin routes only. */
  async getById(id: string): Promise<Order> {
    const row = isUuid(id)
      ? await this.prisma.order.findUnique({ where: { id }, select: ORDER_SELECT })
      : null;
    if (!row) throw new NotFoundException("No order with that id.");
    return toOrder(row);
  }
}
