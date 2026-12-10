import { fakerDE as faker } from "@faker-js/faker";
import type { BookSeed } from "@shelfwise/shared";

import { buildDemoCustomers } from "./demo-customers.ts";
import { type DemoCustomer, type DemoOrder, FAKER_SEED } from "./demo-history.ts";
import { buildDemoOrders } from "./demo-orders.ts";

export function buildDemoData(
  books: readonly BookSeed[],
  today: Date,
): { customers: DemoCustomer[]; orders: DemoOrder[] } {
  faker.seed(FAKER_SEED);
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const customers = buildDemoCustomers(start);
  return { customers, orders: buildDemoOrders(books, customers, start) };
}
