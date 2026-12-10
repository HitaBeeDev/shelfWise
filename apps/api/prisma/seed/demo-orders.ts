import { fakerDE as faker } from "@faker-js/faker";
import {
  BOOK_VAT_RATE_BPS,
  type BookSeed,
  type OrderStatus,
  orderTotals,
  type ShippingMethod,
} from "@shelfwise/shared";

import { address } from "./demo-customers.ts";
import {
  CUSTOMER_COUNT,
  DAY,
  type DemoCustomer,
  type DemoOrder,
  type DemoOrderItem,
  demoOrderNumber,
  HISTORY_DAYS,
  ORDER_COUNT,
} from "./demo-history.ts";

/** Recent orders are still moving; older ones are mostly delivered. */
function statusFor(ageDays: number): OrderStatus {
  const pick = (weights: Partial<Record<OrderStatus, number>>) =>
    faker.helpers.weightedArrayElement(
      Object.entries(weights).map(([value, weight]) => ({ value: value as OrderStatus, weight })),
    );
  if (ageDays < 1) return pick({ PENDING: 1, AUTHORIZED: 2, PAID: 4, FULFILLED: 1 });
  if (ageDays < 4) return pick({ PAID: 3, FULFILLED: 3, SHIPPED: 4, CANCELLED: 1 });
  if (ageDays < 10) return pick({ SHIPPED: 4, DELIVERED: 6, CANCELLED: 1 });
  return pick({ DELIVERED: 18, CANCELLED: 1, REFUNDED: 1, EXPIRED: 1 });
}

export function buildDemoOrders(
  books: readonly BookSeed[],
  customers: readonly DemoCustomer[],
  start: number,
): DemoOrder[] {
  // Popular books sell more: weight by a stable per-book factor.
  const sellable = books.map((book) => ({
    value: book,
    weight: faker.number.int({ min: 1, max: 6 }),
  }));

  return Array.from({ length: ORDER_COUNT }, (_, i) => {
    // More orders recently: a skewed age, most within the last weeks.
    const ageDays = Math.floor(HISTORY_DAYS * faker.number.float({ min: 0, max: 1 }) ** 2);
    const createdAt = new Date(
      start - ageDays * DAY + faker.number.int({ min: 8, max: 21 }) * 3_600_000,
    );
    const guest = faker.number.int({ min: 1, max: 6 }) === 1;
    const customer = guest ? null : faker.number.int({ min: 0, max: CUSTOMER_COUNT - 1 });
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();

    const lines = new Map<string, DemoOrderItem>();
    for (let n = faker.number.int({ min: 1, max: 3 }); lines.size < n;) {
      const book = faker.helpers.weightedArrayElement(sellable);
      if (lines.has(book.isbn)) continue;
      lines.set(book.isbn, {
        isbn: book.isbn,
        title: book.title,
        authorNames: book.authors.map((a) => a.name).join(", "),
        format: book.format,
        unitPriceCents: book.priceCents,
        quantity: faker.helpers.weightedArrayElement([
          { value: 1, weight: 8 },
          { value: 2, weight: 2 },
        ]),
        vatRateBps: BOOK_VAT_RATE_BPS,
      });
    }
    const items = [...lines.values()];
    const subtotal = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
    const method: ShippingMethod =
      faker.number.int({ min: 1, max: 5 }) === 1 ? "EXPRESS" : "STANDARD";
    const totals = orderTotals(subtotal, method);

    return {
      number: demoOrderNumber(createdAt.getUTCFullYear(), i),
      customer,
      email:
        customer === null
          ? faker.internet.email({ firstName, lastName, provider: "example.com" }).toLowerCase()
          : customers[customer]!.email,
      status: statusFor(ageDays),
      ...totals,
      shippingAddress:
        customer === null ? address(firstName, lastName) : customers[customer]!.address,
      createdAt,
      items,
    };
  });
}
