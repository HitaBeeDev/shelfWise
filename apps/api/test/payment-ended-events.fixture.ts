import request from "supertest";

import { PrismaService } from "../src/prisma/prisma.service.js";
import { sendStripeEvent } from "./setup/payment-requests.js";

export function endedEvents(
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

  /** A signed PaymentIntent event for an order, posted to the webhook. */
  const send = (
    type: string,
    orderId: string,
    object: Record<string, unknown>,
    opts: { eventId?: string; paymentIntent?: string } = {},
  ) => {
    const id = opts.eventId ?? `evt_end_${tag}_${eventIds.length}`;
    if (!eventIds.includes(id)) eventIds.push(id);
    return sendStripeEvent(api, secret, {
      id,
      object: "event",
      type,
      data: {
        object: {
          id: opts.paymentIntent ?? `pi_${orderId}`,
          object: "payment_intent",
          currency: "eur",
          metadata: { orderId },
          ...object,
        },
      },
    });
  };
  const authorise = (orderId: string, amount: number) =>
    send("payment_intent.amount_capturable_updated", orderId, {
      status: "requires_capture",
      amount,
      amount_capturable: amount,
    });
  const cancel = (orderId: string, opts: { eventId?: string; paymentIntent?: string } = {}) =>
    send(
      "payment_intent.canceled",
      orderId,
      { status: "canceled", cancellation_reason: "automatic" },
      opts,
    );
  const stock = async () =>
    Object.fromEntries(
      (
        await getPrisma().product.findMany({
          where: { id: { in: Object.values(books) } },
          select: { id: true, stock: true },
        })
      ).map((p) => [p.id, p.stock]),
    );
  const row = (id: string) => getPrisma().order.findUniqueOrThrow({ where: { id } });

  return { send, authorise, cancel, stock, row };
}
