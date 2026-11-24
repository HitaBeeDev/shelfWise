import { Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import {
  type Order,
  type OrderListResponse,
  orderNumberSchema,
  type PageQuery,
} from "@shelfwise/shared";

import { findPage } from "../../common/pagination.js";
import type { RequestUser } from "../../common/request-user.js";
import { isUuid } from "../../common/uuid.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { toOrder, toOrderSummary } from "./order-view.js";

const NOT_FOUND = "No order with that number.";
const SIGN_IN = "Sign in to see your orders.";

const ORDER_SELECT = {
  id: true,
  number: true,
  status: true,
  cancelReason: true,
  email: true,
  subtotalCents: true,
  shippingCents: true,
  shippingDiscountCents: true,
  vatCents: true,
  totalCents: true,
  giftCardCents: true,
  promoCode: true,
  paymentMethod: true,
  paymentLabel: true,
  shippingAddress: true,
  billingAddress: true,
  deliveryPoint: true,
  deliveryNote: true,
  shippingMethod: true,
  authorizedAt: true,
  trackingNumber: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
  statusEvents: { select: { status: true, at: true }, orderBy: [{ at: "asc" }, { id: "asc" }] },
  items: {
    select: {
      id: true,
      productId: true,
      title: true,
      authorNames: true,
      format: true,
      isbn: true,
      unitPriceCents: true,
      quantity: true,
      vatRateBps: true,
      isGift: true,
      giftMessage: true,
      product: { select: { slug: true, coverId: true } },
    },
    orderBy: { id: "asc" },
  },
} satisfies Prisma.OrderSelect;

/**
 * ★ `GET /orders` and `GET /orders/:number` (CHECKLIST 14.4): a signed-in customer's own
 * orders. Ownership is the order's `userId`: a guest order stays out of the account it
 * was placed beside, even with the same email (anyone can type an email at checkout).
 *
 * One order: its owner, or an ADMIN (support looks orders up by the number the customer
 * quotes). Anyone else gets the same 404 as for a number that doesn't exist: order
 * numbers count up, so a 403 would confirm which ones are real.
 */
@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Newest first; `id` breaks ties so pages never repeat or skip a row. */
  async list(user: RequestUser | null, query: PageQuery): Promise<OrderListResponse> {
    if (!user) throw new UnauthorizedException(SIGN_IN);
    const where = { userId: user.id } satisfies Prisma.OrderWhereInput;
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

  /** Any order by id, for the admin routes (role ADMIN, enforced by ContractAuthGuard). */
  async getById(id: string): Promise<Order> {
    const row = isUuid(id)
      ? await this.prisma.order.findUnique({ where: { id }, select: ORDER_SELECT })
      : null;
    if (!row) throw new NotFoundException("No order with that id.");
    return toOrder(row);
  }
}
