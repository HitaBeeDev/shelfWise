import { z } from "zod";

import { deliverableAddressSchema } from "./address";
import { centsSchema, emailSchema, idSchema, timestampSchema } from "./common";
import type { OrderStatus } from "./order";

/*
 * After-sales. The carrier is simulated, return labels are generated PDFs and refunds go
 * through the demo payment provider.
 */

// What a customer may still change

export interface OrderChangeWindow {
  /** Until the payment is captured. */
  canCancel: boolean;
  /** Until the parcel leaves. */
  canChangeAddress: boolean;
  /** Only before payment, since it changes the total. */
  canChangeMethod: boolean;
  /** Shown on the order page; null while everything is possible. */
  reason: string | null;
}

export function orderChangeWindow(status: OrderStatus): OrderChangeWindow {
  switch (status) {
    case "PENDING":
      return { canCancel: true, canChangeAddress: true, canChangeMethod: true, reason: null };
    case "AUTHORIZED":
      return {
        canCancel: true,
        canChangeAddress: true,
        canChangeMethod: false,
        reason: "The payment is authorised, so the shipping method is fixed.",
      };
    case "PAID":
      return {
        canCancel: false,
        canChangeAddress: true,
        canChangeMethod: false,
        reason:
          "Payment is taken: the order can't be cancelled here any more (you can withdraw after delivery). The address can still change until it's packed.",
      };
    case "FULFILLED":
    case "SHIPPED":
    case "DELIVERED":
      return {
        canCancel: false,
        canChangeAddress: false,
        canChangeMethod: false,
        reason: "Your books are packed or on their way, so nothing can change any more.",
      };
    default:
      return {
        canCancel: false,
        canChangeAddress: false,
        canChangeMethod: false,
        reason: "This order is closed.",
      };
  }
}

/** Without `itemId`, cancels the whole order. */
export const orderCancelInputSchema = z.object({ itemId: idSchema.optional() });
export type OrderCancelInput = z.infer<typeof orderCancelInputSchema>;

/** Kept for the order's history, excluded from totals. */
export const cancelledLineSchema = z.object({
  title: z.string(),
  quantity: z.number().int().positive(),
  lineTotalCents: centsSchema,
  at: timestampSchema,
});

export const orderDeliveryUpdateSchema = z.object({
  shippingAddress: deliverableAddressSchema,
  deliveryNote: z.string().trim().max(200).optional(),
  /** Only while PENDING, since it changes the total. */
  shippingMethod: z.enum(["STANDARD", "EXPRESS"]).optional(),
});
export type OrderDeliveryUpdate = z.input<typeof orderDeliveryUpdateSchema>;

export const buyAgainResultSchema = z.object({
  added: z.array(z.object({ title: z.string(), quantity: z.number().int().positive() })),
  skipped: z.array(z.object({ title: z.string(), reason: z.string() })),
});
export type BuyAgainResult = z.infer<typeof buyAgainResultSchema>;

// Shipments and the simulated carrier

export const TRACKING_EVENT_KINDS = [
  "LABEL_CREATED",
  "PICKED_UP",
  "IN_TRANSIT",
  "DELAYED",
  "OUT_FOR_DELIVERY",
  "FAILED_ATTEMPT",
  "DELIVERED",
] as const;
export const trackingEventKindSchema = z.enum(TRACKING_EVENT_KINDS);
export type TrackingEventKind = z.infer<typeof trackingEventKindSchema>;

export const TRACKING_EVENT_LABEL: Record<TrackingEventKind, string> = {
  LABEL_CREATED: "Shipping label created",
  PICKED_UP: "Handed to the carrier",
  IN_TRANSIT: "In transit",
  DELAYED: "Delayed",
  OUT_FOR_DELIVERY: "Out for delivery",
  FAILED_ATTEMPT: "Delivery attempt failed",
  DELIVERED: "Delivered",
};

export const trackingEventSchema = z.object({
  kind: trackingEventKindSchema,
  at: timestampSchema,
  location: z.string(),
  detail: z.string().nullable(),
});
export type TrackingEvent = z.infer<typeof trackingEventSchema>;

export const shipmentSchema = z.object({
  id: idSchema,
  carrier: z.string(),
  trackingNumber: z.string(),
  shippedAt: timestampSchema,
  /** From `deliveryEstimate`. */
  estimatedDelivery: z.object({ earliest: z.string(), latest: z.string() }),
  status: trackingEventKindSchema,
  items: z.array(z.object({ title: z.string(), quantity: z.number().int().positive() })),
  events: z.array(trackingEventSchema),
});
export type Shipment = z.infer<typeof shipmentSchema>;

/** Public, so no names or addresses. */
export const trackingSchema = z.object({
  carrier: z.string(),
  trackingNumber: z.string(),
  status: trackingEventKindSchema,
  estimatedDelivery: z.object({ earliest: z.string(), latest: z.string() }),
  events: z.array(trackingEventSchema),
});
export type Tracking = z.infer<typeof trackingSchema>;

const STEPS: readonly { kind: TrackingEventKind; hour: number; location: string }[] = [
  { kind: "LABEL_CREATED", hour: 0, location: "Shelfwise warehouse, Berlin" },
  { kind: "PICKED_UP", hour: 3, location: "Berlin-Mitte depot" },
  { kind: "IN_TRANSIT", hour: 10, location: "Parcel centre Börnicke" },
  { kind: "OUT_FOR_DELIVERY", hour: 22, location: "Local delivery base" },
  { kind: "DELIVERED", hour: 26, location: "Recipient" },
];

function bucket(trackingNumber: string): number {
  let h = 0;
  for (const c of trackingNumber) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 100;
}

/**
 * The simulated carrier. Deterministic per tracking number so the API, its sweep and the
 * tests agree: ~15% of parcels are a day late, ~15% miss the customer once. `speed`
 * fast-forwards carrier time (60 = one carrier hour per real minute).
 */
export function simulateTracking(input: {
  trackingNumber: string;
  shippedAt: Date;
  now: Date;
  speed: number;
}): TrackingEvent[] {
  const b = bucket(input.trackingNumber);
  const twist = b < 15 ? "DELAYED" : b < 30 ? "FAILED_ATTEMPT" : "NONE";
  const plan: { kind: TrackingEventKind; hour: number; location: string; detail: string | null }[] =
    [];
  for (const step of STEPS) {
    if (twist === "DELAYED" && step.kind === "OUT_FOR_DELIVERY") {
      plan.push({
        kind: "DELAYED",
        hour: 18,
        location: "Parcel centre Börnicke",
        detail: "High parcel volume: your parcel arrives a day later.",
      });
    }
    const late = twist === "DELAYED" && step.hour >= 22 ? 24 : 0;
    if (twist === "FAILED_ATTEMPT" && step.kind === "DELIVERED") {
      plan.push({
        kind: "FAILED_ATTEMPT",
        hour: 24,
        location: "Recipient",
        detail: "Nobody was home. We'll try again on the next working day.",
      });
      plan.push({ kind: "OUT_FOR_DELIVERY", hour: 46, location: step.location, detail: null });
      plan.push({ ...step, hour: 50, detail: null });
      continue;
    }
    plan.push({ ...step, hour: step.hour + late, detail: null });
  }
  const elapsedHours =
    ((input.now.getTime() - input.shippedAt.getTime()) / 3_600_000) * Math.max(1, input.speed);
  return plan
    .filter((p) => p.hour <= elapsedHours)
    .map((p) => ({
      kind: p.kind,
      at: new Date(
        input.shippedAt.getTime() + (p.hour * 3_600_000) / Math.max(1, input.speed),
      ).toISOString(),
      location: p.location,
      detail: p.detail,
    }));
}

// Returns

export const RETURN_REASONS = [
  "WITHDRAWAL",
  "DAMAGED",
  "WRONG_EDITION",
  "MISSING_PAGES",
  "MISSING_ITEM",
  "NOT_ARRIVED",
] as const;
export const returnReasonSchema = z.enum(RETURN_REASONS);
export type ReturnReason = z.infer<typeof returnReasonSchema>;

export const RETURN_REASON_LABEL: Record<ReturnReason, string> = {
  WITHDRAWAL: "Changed my mind (14-day withdrawal)",
  DAMAGED: "Arrived damaged",
  WRONG_EDITION: "Wrong edition or book",
  MISSING_PAGES: "Pages missing or misprinted",
  MISSING_ITEM: "A book was missing from the parcel",
  NOT_ARRIVED: "The parcel didn't arrive",
};

/** Nothing to send back. */
export const NO_SHIP_BACK: readonly ReturnReason[] = ["MISSING_ITEM", "NOT_ARRIVED"];

export const RETURN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "RECEIVED",
  "REFUND_STARTED",
  "REFUNDED",
  "REPLACEMENT_SENT",
  "REJECTED",
] as const;
export const returnStatusSchema = z.enum(RETURN_STATUSES);
export type ReturnStatus = z.infer<typeof returnStatusSchema>;

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  RECEIVED: "Received by us",
  REFUND_STARTED: "Refund started",
  REFUNDED: "Refunded",
  REPLACEMENT_SENT: "Replacement sent",
  REJECTED: "Not accepted",
};

export const RETURN_TRANSITIONS: Readonly<Record<ReturnStatus, readonly ReturnStatus[]>> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED", "REFUND_STARTED", "REPLACEMENT_SENT"],
  RECEIVED: ["REFUND_STARTED", "REPLACEMENT_SENT"],
  REFUND_STARTED: ["REFUNDED"],
  REFUNDED: [],
  REPLACEMENT_SENT: [],
  REJECTED: [],
};

export const RETURN_PHOTOS_MAX = 3;
/** Per photo. The demo stores photos as data URLs with the return, not in a file store. */
export const RETURN_PHOTO_MAX_BYTES = 400_000;

export const returnInputSchema = z.object({
  items: z
    .array(z.object({ itemId: idSchema, quantity: z.number().int().positive() }))
    .min(1, "Pick at least one book"),
  reason: returnReasonSchema,
  description: z.string().trim().max(1000).optional(),
  resolution: z.enum(["REFUND", "REPLACEMENT"]),
  photos: z
    .array(
      z
        .string()
        .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "JPEG, PNG or WebP only")
        .max(Math.ceil((RETURN_PHOTO_MAX_BYTES * 4) / 3) + 40, "Each photo at most 400 KB"),
    )
    .max(RETURN_PHOTOS_MAX)
    .default([]),
});
export type ReturnInput = z.input<typeof returnInputSchema>;

export const returnSchema = z.object({
  id: idSchema,
  number: z.string(),
  orderNumber: z.string(),
  status: returnStatusSchema,
  reason: returnReasonSchema,
  resolution: z.enum(["REFUND", "REPLACEMENT"]),
  description: z.string().nullable(),
  items: z.array(
    z.object({ itemId: idSchema, title: z.string(), quantity: z.number().int().positive() }),
  ),
  refundCents: centsSchema,
  photoCount: z.number().int().nonnegative(),
  needsLabel: z.boolean(),
  history: z.array(z.object({ status: returnStatusSchema, at: timestampSchema })),
  createdAt: timestampSchema,
});
export type OrderReturn = z.infer<typeof returnSchema>;
export const returnListSchema = z.object({ returns: z.array(returnSchema) });

export const WITHDRAWAL_DAYS = 14;
export const DEFECT_CLAIM_DAYS = 30;

/**
 * The 14-day withdrawal right (§ 355 BGB) runs from delivery. Defects are accepted for 30
 * days in the demo; the legal warranty is longer, and a real shop would handle older
 * claims by hand.
 */
export function returnEligibility(input: {
  status: OrderStatus;
  deliveredAt: Date | null;
  shippedAt: Date | null;
  reason: ReturnReason;
  now: Date;
}): { ok: true } | { ok: false; message: string } {
  const days = (from: Date) => (input.now.getTime() - from.getTime()) / 86_400_000;
  if (input.reason === "NOT_ARRIVED") {
    if (input.status !== "SHIPPED" && input.status !== "DELIVERED") {
      return { ok: false, message: "The order hasn't been shipped yet." };
    }
    if (input.shippedAt && days(input.shippedAt) < 2) {
      return { ok: false, message: "Give the parcel two days; then we'll look for it." };
    }
    return { ok: true };
  }
  if (input.status !== "DELIVERED" || !input.deliveredAt) {
    return { ok: false, message: "Returns open once the order is delivered." };
  }
  const limit = input.reason === "WITHDRAWAL" ? WITHDRAWAL_DAYS : DEFECT_CLAIM_DAYS;
  if (days(input.deliveredAt) > limit) {
    return {
      ok: false,
      message:
        input.reason === "WITHDRAWAL"
          ? `The ${WITHDRAWAL_DAYS}-day withdrawal period has ended.`
          : `Problems can be reported within ${DEFECT_CLAIM_DAYS} days of delivery; please contact us.`,
    };
  }
  return { ok: true };
}

export const adminReturnUpdateSchema = z.object({
  status: returnStatusSchema,
  note: z.string().trim().max(500).optional(),
});

// Support requests

export const SUPPORT_TOPICS = [
  "ORDER_QUESTION",
  "NOT_ARRIVED",
  "WRONG_BOOK",
  "DAMAGED",
  "PAYMENT",
  "ACCOUNT",
  "OTHER",
] as const;
export const supportTopicSchema = z.enum(SUPPORT_TOPICS);
export type SupportTopic = z.infer<typeof supportTopicSchema>;

export const SUPPORT_TOPIC_LABEL: Record<SupportTopic, string> = {
  ORDER_QUESTION: "A question about my order",
  NOT_ARRIVED: "My order hasn't arrived",
  WRONG_BOOK: "I got the wrong book",
  DAMAGED: "A book arrived damaged",
  PAYMENT: "Payment or invoice",
  ACCOUNT: "My account",
  OTHER: "Something else",
};

/** A report about an order without a full return. */
export const PROBLEM_TOPICS: readonly SupportTopic[] = ["NOT_ARRIVED", "WRONG_BOOK", "DAMAGED"];

export const supportInputSchema = z.object({
  topic: supportTopicSchema,
  /** Guests only; signed-in requests use the account's address. */
  email: emailSchema.optional(),
  name: z.string().trim().min(1).max(100).optional(),
  orderNumber: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "Tell us a little more (10 characters at least)").max(4000),
  attachments: z
    .array(
      z
        .string()
        .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "JPEG, PNG or WebP only")
        .max(Math.ceil((RETURN_PHOTO_MAX_BYTES * 4) / 3) + 40, "Each image at most 400 KB"),
    )
    .max(3)
    .default([]),
});
export type SupportInput = z.input<typeof supportInputSchema>;

export const SUPPORT_STATUSES = ["OPEN", "ANSWERED", "CLOSED"] as const;

export const supportRequestSchema = z.object({
  id: idSchema,
  number: z.string(),
  topic: supportTopicSchema,
  orderNumber: z.string().nullable(),
  message: z.string(),
  status: z.enum(SUPPORT_STATUSES),
  answer: z.string().nullable(),
  attachmentCount: z.number().int().nonnegative(),
  createdAt: timestampSchema,
  answeredAt: timestampSchema.nullable(),
});
export type SupportRequest = z.infer<typeof supportRequestSchema>;
export const supportRequestListSchema = z.object({ requests: z.array(supportRequestSchema) });

export const SUPPORT_HOURS = "Monday to Friday, 9:00–17:00 (Berlin)";
export const SUPPORT_RESPONSE_TIME = "within one working day";

export const adminSupportAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(4000),
  close: z.boolean().default(true),
});
