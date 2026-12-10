import type { Address, BookSeed, OrderStatus } from "@shelfwise/shared";

export const FAKER_SEED = 20_261_103;
export const CUSTOMER_COUNT = 50;
export const ORDER_COUNT = 160;
/** Orders spread over this many days before the reference day. */
export const HISTORY_DAYS = 120;

/**
 * Demo order numbers live in a reserved range, SW-YYYY-9xxxxx; real checkouts count up
 * from 000001. Their dates (and so the year in the number) follow the day the seed runs,
 * so the seed replaces the demo orders it no longer generates instead of piling up.
 */
export const DEMO_ORDER_NUMBER = /^SW-\d{4}-9\d{5}$/;
export const demoOrderNumber = (year: number, index: number) =>
  `SW-${year}-${String(900_001 + index).padStart(6, "0")}`;
export const DAY = 86_400_000;

export interface DemoCustomer {
  email: string;
  name: string;
  createdAt: Date;
  address: Address;
}

export interface DemoOrderItem {
  isbn: string;
  title: string;
  authorNames: string;
  format: BookSeed["format"];
  unitPriceCents: number;
  quantity: number;
  vatRateBps: number;
}

export interface DemoOrder {
  number: string;
  /** Index into the customers list; null for a guest checkout. */
  customer: number | null;
  email: string;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  vatCents: number;
  totalCents: number;
  shippingAddress: Address;
  createdAt: Date;
  items: DemoOrderItem[];
}
