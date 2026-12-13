import type { CancelReason, OrderStatus, ShippingMethod } from "@shelfwise/shared";

import type { DemoBook, DemoBooks } from "./demo-books.js";

export interface DemoOrder {
  books: DemoBook[];
  daysAgo: number;
  method: ShippingMethod;
  /** Every status the order went through, with the hours after it was placed. */
  timeline: [status: OrderStatus, hoursLater: number][];
  cancelReason?: CancelReason;
  shipped?: boolean;
}

const PAID: DemoOrder["timeline"] = [
  ["PENDING", 0],
  ["AUTHORIZED", 0.05],
  ["PAID", 0.1],
];

/** Oldest first. The books are ones the reader owns, as if bought here. */
export const demoOrders = (books: DemoBooks): DemoOrder[] => [
  {
    books: books.read.slice(0, 3),
    daysAgo: 64,
    method: "STANDARD",
    timeline: [...PAID, ["FULFILLED", 20], ["SHIPPED", 26], ["DELIVERED", 74]],
    shipped: true,
  },
  {
    books: books.read.slice(3, 4),
    daysAgo: 36,
    method: "EXPRESS",
    timeline: [
      ["PENDING", 0],
      ["CANCELLED", 2],
    ],
    cancelReason: "CUSTOMER_REQUEST",
  },
  {
    books: books.reading.slice(0, 2),
    daysAgo: 2,
    method: "STANDARD",
    timeline: [...PAID, ["FULFILLED", 22], ["SHIPPED", 48]],
    shipped: true,
  },
  {
    books: books.shelfToRead.slice(0, 2),
    daysAgo: 0.2,
    method: "STANDARD",
    timeline: PAID,
  },
];
