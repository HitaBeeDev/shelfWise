import { fakerDE as faker } from "@faker-js/faker";
import type { BookSeed } from "@shelfwise/shared";

import type { DemoOrder } from "./demo-history.ts";
import { pickTemplate } from "./pick-review-template.ts";

export interface DemoReview {
  isbn: string;
  /** Index into the demo customers list. */
  customer: number;
  rating: number;
  body: string;
  verifiedPurchase: boolean;
  createdAt: Date;
}

/** Statuses after which the customer has (or had) the book: verified purchase. */
const RECEIVED = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);
/** Share of received order lines that get reviewed, and extra unverified reviews. */
const REVIEW_CHANCE = 0.45;
const UNVERIFIED_REVIEWS = 40;
const DAY = 86_400_000;

export function buildReviews(
  books: readonly BookSeed[],
  orders: readonly DemoOrder[],
  customerCount: number,
  today: Date,
): DemoReview[] {
  faker.seed(20_261_104);
  const byIsbn = new Map(books.map((book) => [book.isbn, book]));
  // Who received what: decides verifiedPurchase for every review, however it came about.
  const received = new Set(
    orders.flatMap((order) =>
      order.customer !== null && RECEIVED.has(order.status)
        ? order.items.map((item) => `${order.customer}|${item.isbn}`)
        : [],
    ),
  );
  const reviews = new Map<string, DemoReview>();
  const add = (review: DemoReview) => {
    const key = `${review.customer}|${review.isbn}`; // one per user per product
    if (!reviews.has(key)) reviews.set(key, { ...review, verifiedPurchase: received.has(key) });
  };

  // Buyers reviewing what they received, a few days to weeks after ordering.
  for (const order of orders) {
    if (order.customer === null || !RECEIVED.has(order.status)) continue;
    for (const item of order.items) {
      const book = byIsbn.get(item.isbn);
      if (!book || faker.number.float({ min: 0, max: 1 }) > REVIEW_CHANCE) continue;
      const template = pickTemplate(book);
      add({
        isbn: book.isbn,
        customer: order.customer,
        rating: template.rating,
        body: template.body,
        verifiedPurchase: true,
        createdAt: new Date(
          order.createdAt.getTime() + faker.number.int({ min: 4, max: 30 }) * DAY,
        ),
      });
    }
  }

  // Some customers review books they didn't buy here.
  // Start of the day, like the orders: the same day always gives the same dates.
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  for (let i = 0; i < UNVERIFIED_REVIEWS; i++) {
    const book = faker.helpers.arrayElement(books);
    const template = pickTemplate(book);
    add({
      isbn: book.isbn,
      customer: faker.number.int({ min: 0, max: customerCount - 1 }),
      rating: template.rating,
      body: template.body,
      verifiedPurchase: false,
      createdAt: new Date(now - faker.number.int({ min: 1, max: 200 }) * DAY),
    });
  }

  // A buyer's review of a very recent order would land in the future: those wait.
  return [...reviews.values()]
    .filter((review) => review.createdAt.getTime() <= now)
    .sort((a, b) => a.isbn.localeCompare(b.isbn) || a.customer - b.customer);
}
