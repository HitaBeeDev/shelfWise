import type { CancelReason, OrderStatus } from "@shelfwise/shared";

/** How each status reads to a customer (not the internal names). */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Awaiting payment",
  AUTHORIZED: "Payment approved",
  PAID: "Paid",
  FULFILLED: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
};

/** The admin's names: the real states, not the customer wording. */
export const ADMIN_ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending payment",
  AUTHORIZED: "Authorised",
  PAID: "Paid",
  FULFILLED: "Fulfilled",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
  REFUNDED: "Refunded",
};

export const ORDER_STATUS_TONE: Record<
  OrderStatus,
  "neutral" | "accent" | "success" | "warning" | "danger" | "outline"
> = {
  PENDING: "warning",
  AUTHORIZED: "warning",
  PAID: "accent",
  FULFILLED: "accent",
  SHIPPED: "accent",
  DELIVERED: "success",
  CANCELLED: "danger",
  EXPIRED: "outline",
  REFUNDED: "outline",
};

export const CANCEL_REASON_LABEL: Record<CancelReason, string> = {
  OUT_OF_STOCK: "Out of stock",
  PAYMENT_FAILED: "Payment failed",
  CUSTOMER_REQUEST: "Customer request",
  ADMIN: "Cancelled by the shop",
};

export const CANCEL_REASON_TEXT: Record<CancelReason, string> = {
  OUT_OF_STOCK: "A book sold out before your payment went through. You weren't charged.",
  PAYMENT_FAILED: "The payment didn't go through. You weren't charged.",
  CUSTOMER_REQUEST: "Cancelled at your request.",
  ADMIN: "Cancelled by the shop. Any payment was returned.",
};

/** The happy path, in order; the timeline marks how far an order got. */
export const ORDER_FLOW: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Order placed" },
  { status: "AUTHORIZED", label: "Payment approved" },
  { status: "PAID", label: "Paid" },
  { status: "FULFILLED", label: "Being prepared" },
  { status: "SHIPPED", label: "Shipped" },
  { status: "DELIVERED", label: "Delivered" },
];

export const TERMINAL: OrderStatus[] = ["CANCELLED", "EXPIRED", "REFUNDED"];

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));
