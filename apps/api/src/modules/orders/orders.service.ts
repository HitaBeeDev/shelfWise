import { Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import {
  addDays,
  type Order,
  type OrderListQueryInput,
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
  shipments: {
    select: { id: true, carrier: true, trackingNumber: true, shippedAt: true, items: true },
    orderBy: { shippedAt: "asc" },
  },
  cancelledLines: {
    select: { title: true, quantity: true, lineTotalCents: true, at: true },
    orderBy: { at: "asc" },
  },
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

/** Berlin midnight of a `YYYY-MM-DD` day as an instant (+01:00 or +02:00). */
function berlinStart(day: string): Date {
  for (const offset of ["+01:00", "+02:00"]) {
    const instant = new Date(`${day}T00:00:00${offset}`);
    const hour = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(instant);
    if (hour === "00") return instant;
  }
  return new Date(`${day}T00:00:00Z`);
}

/**
 * ★ "My orders" filters (CHECKLIST 25.9): a search that matches the order number or any
 * book title on it (case-insensitive), a status, and order dates as Berlin days,
 * inclusive. Always inside the user's own orders (the caller adds `userId`).
 */
export function orderFilters(query: {
  q?: string;
  status?: Order["status"];
  from?: string;
  to?: string;
}): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (query.q) {
    where.OR = [
      { number: { contains: query.q, mode: "insensitive" } },
      { items: { some: { title: { contains: query.q, mode: "insensitive" } } } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.from || query.to) {
    where.createdAt = {
      ...(query.from ? { gte: berlinStart(query.from) } : {}),
      // Inclusive: before the start of the next Berlin day (23 or 25 hours on DST days).
      ...(query.to ? { lt: berlinStart(addDays(query.to, 1)) } : {}),
    };
  }
  return where;
}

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

  /** Any order by id, for the admin routes (role ADMIN, enforced by ContractAuthGuard). */
  async getById(id: string): Promise<Order> {
    const row = isUuid(id)
      ? await this.prisma.order.findUnique({ where: { id }, select: ORDER_SELECT })
      : null;
    if (!row) throw new NotFoundException("No order with that id.");
    return toOrder(row);
  }
}
