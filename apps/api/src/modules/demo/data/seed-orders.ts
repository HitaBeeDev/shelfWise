import { randomInt } from "node:crypto";

import { BOOK_VAT_RATE_BPS, DEMO_ACCOUNTS, orderTotals } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import { formatOrderNumber } from "../../orders/order-number.js";
import { HOME } from "./demo-addresses.js";
import { daysBefore } from "./demo-days.js";
import type { DemoOrder } from "./demo-orders.js";

type Tx = Prisma.TransactionClient;

const HOUR_MS = 3_600_000;
const demoTrackingNumber = () => `DEMO${Array.from({ length: 16 }, () => randomInt(10)).join("")}`;

/** History only: no payment ever existed, so there is no payment id to look up. */
export async function seedOrder(tx: Tx, userId: string, order: DemoOrder, now: Date) {
  const createdAt = daysBefore(now, order.daysAgo);
  const at = (hours: number) => new Date(createdAt.getTime() + hours * HOUR_MS);
  const when = new Map(order.timeline.map(([status, hours]) => [status, at(hours)]));
  const [status] = order.timeline.at(-1)!;
  const trackingNumber = order.shipped ? demoTrackingNumber() : null;
  const [{ counter }] = await tx.$queryRaw<[{ counter: bigint }]>`
    SELECT nextval('order_number_seq') AS counter`;
  const row = await tx.order.create({
    data: {
      number: formatOrderNumber(Number(counter), createdAt),
      userId,
      email: DEMO_ACCOUNTS.guest.email,
      isDemo: true,
      status,
      cancelReason: order.cancelReason ?? null,
      ...orderTotals(
        order.books.reduce((sum, book) => sum + book.priceCents, 0),
        order.method,
      ),
      shippingAddress: HOME,
      shippingMethod: order.method,
      authorizedAt: when.get("AUTHORIZED") ?? null,
      trackingNumber,
      ...(when.has("PAID") && { paymentMethod: "card", paymentLabel: "Visa •••• 4242" }),
      createdAt,
      items: {
        create: order.books.map((book) => ({
          productId: book.id,
          title: book.title,
          authorNames: book.authorNames,
          format: book.format,
          isbn: book.isbn,
          unitPriceCents: book.priceCents,
          quantity: 1,
          vatRateBps: BOOK_VAT_RATE_BPS,
        })),
      },
      statusEvents: { create: order.timeline.map(([s, hours]) => ({ status: s, at: at(hours) })) },
    },
    select: { id: true, items: { select: { id: true, quantity: true } } },
  });
  if (trackingNumber) {
    await tx.shipment.create({
      data: {
        orderId: row.id,
        trackingNumber,
        shippedAt: when.get("SHIPPED")!,
        deliveredAt: when.get("DELIVERED") ?? null,
        items: row.items.map((item) => ({ orderItemId: item.id, quantity: item.quantity })),
      },
      select: { id: true },
    });
  }
  return row.id;
}
