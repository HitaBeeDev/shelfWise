import { z } from "zod";

import { centsSchema, idSchema, orderNumberSchema, slugSchema, timestampSchema } from "./common";
import { orderStatusSchema } from "./order";

/**
 * Admin live feed (Socket.IO namespace `/admin`). Emitted only after the database commit;
 * the worker emits through `@socket.io/redis-emitter`.
 */
export const orderCreatedEventSchema = z.object({
  orderId: idSchema,
  number: orderNumberSchema,
  totalCents: centsSchema,
  itemCount: z.number().int().positive(),
  at: timestampSchema,
});

export const orderPaidEventSchema = orderCreatedEventSchema.extend({});

export const orderStatusChangedEventSchema = z.object({
  orderId: idSchema,
  number: orderNumberSchema,
  from: orderStatusSchema,
  to: orderStatusSchema,
  at: timestampSchema,
});

export const stockLowEventSchema = z.object({
  productId: idSchema,
  slug: slugSchema,
  title: z.string(),
  stock: z.number().int().nonnegative(),
  threshold: z.number().int().nonnegative(),
  at: timestampSchema,
});

/** The client validates every payload it receives. */
export const adminSocketEvents = {
  "order.created": orderCreatedEventSchema,
  "order.paid": orderPaidEventSchema,
  "order.status_changed": orderStatusChangedEventSchema,
  "stock.low": stockLowEventSchema,
} as const;

export type AdminSocketEventName = keyof typeof adminSocketEvents;
export type AdminSocketEvent<N extends AdminSocketEventName = AdminSocketEventName> = {
  [K in N]: { name: K; payload: z.infer<(typeof adminSocketEvents)[K]> };
}[N];

export type AdminServerToClientEvents = {
  [K in AdminSocketEventName]: (payload: z.infer<(typeof adminSocketEvents)[K]>) => void;
};
