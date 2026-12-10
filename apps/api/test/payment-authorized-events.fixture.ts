import request from "supertest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { sendStripeEvent } from "./setup/payment-requests.js";

export function authorizedEvents(
  api: () => ReturnType<typeof request>,
  getPrisma: () => PrismaService,
  options: {
    eventIds: string[];
    tag: string;
    secret: string;
    books: Record<string, string>;
  },
) {
  const { eventIds, tag, secret, books } = options;

  /** Stripe's "authorised" event for an order, signed, posted to the webhook. */
  const authorised = (
    orderId: string,
    amount: number,
    opts: { eventId?: string; paymentIntent?: string } = {},
  ) => {
    const id = opts.eventId ?? `evt_auth_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    return sendStripeEvent(api, secret, {
      id,
      object: "event",
      type: "payment_intent.amount_capturable_updated",
      data: {
        object: {
          id: opts.paymentIntent ?? `pi_${orderId}`,
          object: "payment_intent",
          status: "requires_capture",
          currency: "eur",
          amount,
          amount_capturable: amount,
          metadata: { orderId },
        },
      },
    });
  };
  const stock = async () =>
    Object.fromEntries(
      (
        await getPrisma().product.findMany({
          where: { id: { in: Object.values(books) } },
          select: { id: true, stock: true },
        })
      ).map((p) => [p.id, p.stock]),
    );
  const status = async (orderId: string) =>
    (await getPrisma().order.findUniqueOrThrow({ where: { id: orderId } })).status;

  return { authorised, stock, status };
}
