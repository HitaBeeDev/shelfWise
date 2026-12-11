import {
  type AdminKpis,
  type EndpointResponse,
  type Order,
  type OrderSummary,
} from "@shelfwise/shared";

export type OrderList = EndpointResponse<"admin.orders.list">;

export const at = "2026-11-03T10:00:00.000Z";

export function order(id: string, overrides: Partial<Order> = {}): Order {
  return {
    id,
    number: `SW-2026-${id.padStart(6, "0")}`,
    status: "PENDING",
    cancelReason: null,
    email: `reader${id}@example.com`,
    items: [
      {
        id: `i${id}`,
        productId: "prd_1",
        productSlug: "a-book",
        title: "A Book",
        authorNames: "An Author",
        format: "PAPERBACK",
        isbn: "9783161484100",
        coverId: null,
        quantity: 2,
        unitPriceCents: 1000,
        lineTotalCents: 2000,
        vatRateBps: 700,
        gift: null,
      },
    ],
    totals: {
      subtotalCents: 2000,
      shippingCents: 395,
      shippingDiscountCents: 0,
      totalCents: 2395,
      vatCents: 157,
      giftCardCents: 0,
    },
    currency: "EUR",
    shippingAddress: { fullName: "A", line1: "B", postalCode: "1", city: "C", country: "DE" },
    billingAddress: null,
    deliveryPoint: null,
    deliveryNote: null,
    shippingMethod: "STANDARD",
    promoCode: null,
    payment: null,
    trackingNumber: null,
    shipments: [],
    cancelledLines: [],
    history: [{ status: "PENDING", at }],
    createdAt: at,
    ...overrides,
  };
}

export function list(
  items: OrderSummary[],
  page = 1,
  limit = 20,
  totalItems = items.length,
): OrderList {
  return {
    items,
    pageInfo: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

export const kpis: AdminKpis = {
  revenueCents: { today: 1000, last7Days: 5000, last30Days: 20000 },
  orders: { today: 1, last7Days: 4, last30Days: 10 },
  averageOrderValueCents: 2000,
  lowStockCount: 2,
  topBooks: [],
  revenueSeries: [
    { date: "2026-11-02", revenueCents: 3000, orders: 2 },
    { date: "2026-11-03", revenueCents: 1000, orders: 1 },
  ],
};
