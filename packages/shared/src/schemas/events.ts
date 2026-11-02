import { z } from "zod";

import { centsSchema, idSchema, orderNumberSchema, slugSchema, timestampSchema } from "./common";
import { orderStatusSchema } from "./order";

/**
 * Admin live feed over Socket.IO, namespace `/admin`. Emitted only after the database
 * commit, by the API or by the worker (via `@socket.io/redis-emitter`).
 */
export const orderCreatedEventSchema = z.object({
  orderId: idSchema,
  number: orderNumberSchema,
  totalCents: centsSchema,
  itemCount: z.number().int().positive(),
  at: timestampSchema,
});

/** Same fields as `order.created`, a separate schema so each event has its own name. */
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

/** Event name → payload schema. The client validates every payload it receives. */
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

/** Typed map for Socket.IO's generics: `Socket<AdminServerToClientEvents>`. */
export type AdminServerToClientEvents = {
  [K in AdminSocketEventName]: (payload: z.infer<(typeof adminSocketEvents)[K]>) => void;
};
