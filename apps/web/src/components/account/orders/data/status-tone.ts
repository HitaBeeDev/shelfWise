import type { OrderStatus } from "@shelfwise/shared";

/** Success (green), pending (amber), in progress (ink), inactive (grey), failed (red). */
export type StatusTone = "done" | "pending" | "moving" | "inactive" | "failed";

export const STATUS_TONE: Record<OrderStatus, StatusTone> = {
  PENDING: "pending",
  AUTHORIZED: "pending",
  PAID: "moving",
  FULFILLED: "moving",
  SHIPPED: "moving",
  DELIVERED: "done",
  CANCELLED: "failed",
  EXPIRED: "inactive",
  REFUNDED: "inactive",
};

/** No real parcel moves; the label says so. */
export const SIMULATED_FULFILMENT: readonly OrderStatus[] = ["FULFILLED", "SHIPPED", "DELIVERED"];
