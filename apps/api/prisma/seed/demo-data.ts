/**
 * Demo customers and order history for the admin dashboard, generated with Faker from a
 * fixed seed. Pure: everything is built in memory from the books and a reference day;
 * seed.ts writes it.
 *
 * Deterministic: the same books and the same day give the same people and orders. Dates
 * count back from the reference day (the day the seed runs), so "revenue today / 7 days
 * / 30 days" on the dashboard always has data.
 */
import { fakerDE as faker } from "@faker-js/faker";
import {
  type Address,
  BOOK_VAT_RATE_BPS,
  type BookSeed,
  DEMO_ACCOUNTS,
  type OrderStatus,
  orderTotals,
  type ShippingMethod,
} from "@shelfwise/shared";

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

const DAY = 86_400_000;

function address(firstName: string, lastName: string): Address {
  const country = faker.helpers.weightedArrayElement([
    { value: "DE" as const, weight: 8 },
    { value: "AT" as const, weight: 1 },
    { value: "CH" as const, weight: 1 },
  ]);
  return {
    fullName: `${firstName} ${lastName}`,
    line1: faker.location.streetAddress(),
    postalCode: country === "DE" ? faker.location.zipCode("#####") : faker.location.zipCode("####"),
    city: faker.location.city(),
    country,
  };
}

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

export function buildDemoData(
  books: readonly BookSeed[],
  today: Date,
): { customers: DemoCustomer[]; orders: DemoOrder[] } {
  faker.seed(FAKER_SEED);
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());

  const customers: DemoCustomer[] = Array.from({ length: CUSTOMER_COUNT }, (_, i) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    // Customer 0 is the public demo customer: same random draws, so everyone else stays
    // the same, but the demo account gets real order history and reviews.
    if (i === 0) {
      const [first = "Rosa", last = "Reader"] = DEMO_ACCOUNTS.customer.name.split(" ");
      faker.internet.email();
      faker.number.int({ min: HISTORY_DAYS, max: 365 });
      return {
        email: DEMO_ACCOUNTS.customer.email,
        name: DEMO_ACCOUNTS.customer.name,
        createdAt: new Date(start - 200 * DAY),
        address: address(first, last),
      };
    }
    return {
      // example.com: reserved for examples, so no seeded address can reach a real inbox.
      email: faker.internet
        .email({ firstName, lastName, provider: "example.com", allowSpecialCharacters: false })
        .toLowerCase()
        .replace("@", `${i}@`),
      name: `${firstName} ${lastName}`,
      createdAt: new Date(start - faker.number.int({ min: HISTORY_DAYS, max: 365 }) * DAY),
      address: address(firstName, lastName),
    };
  });

  // Popular books sell more: weight by a stable per-book factor.
  const sellable = books.map((book) => ({
    value: book,
    weight: faker.number.int({ min: 1, max: 6 }),
  }));

  const orders: DemoOrder[] = Array.from({ length: ORDER_COUNT }, (_, i) => {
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

  return { customers, orders };
}
