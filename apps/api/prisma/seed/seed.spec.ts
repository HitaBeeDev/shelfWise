import type { BookSeed } from "@shelfwise/shared";
import { orderNumberSchema, vatFromGross } from "@shelfwise/shared";

import { buildDemoData, CUSTOMER_COUNT, DEMO_ORDER_NUMBER, ORDER_COUNT } from "./demo-data.ts";
import { GENRES } from "./genres.ts";
import { buildReviews, REVIEW_TEMPLATES } from "./reviews.ts";
import { slugify, uniqueSlugs } from "./slugs.ts";

const book = (isbn: string, priceCents: number, extra: Partial<BookSeed> = {}): BookSeed =>
  ({
    genre: "mystery",
    language: "en",
    ...extra,
    isbn,
    title: `Book ${isbn}`,
    authors: [{ name: "A. Writer", openLibraryKey: null, role: "AUTHOR" }],
    format: "PAPERBACK",
    priceCents,
  }) as BookSeed;

const books = Array.from({ length: 20 }, (_, i) =>
  book(String(9780000000000 + i), 800 + i * 37, {
    language: i % 3 === 0 ? "de" : "en",
    genre: i % 2 === 0 ? "history" : "mystery",
  }),
);
const today = new Date("2026-11-03T10:00:00Z");

describe("genres", () => {
  // That they cover every genre the pipeline assigns: scripts/catalog-plan.test.ts.
  it("nest one level deep under existing parents", () => {
    const parents = new Set(GENRES.filter((g) => g.parent === null).map((g) => g.slug));
    for (const genre of GENRES.filter((g) => g.parent !== null)) {
      expect(parents).toContain(genre.parent);
    }
  });
});

describe("slugs", () => {
  it("transliterate German letters and drop accents", () => {
    expect(slugify("Der große Gatsby")).toBe("der-grosse-gatsby");
    expect(slugify("Ängste & Träume – Teil 2")).toBe("aengste-traeume-teil-2");
    expect(slugify("Les Misérables")).toBe("les-miserables");
  });

  it("romanise Cyrillic instead of dropping the title, and stay at most 80 characters", () => {
    expect(slugify("Мы paperback en")).toBe("my-paperback-en");
    expect(slugify("Мастер и Маргарита")).toBe("master-i-margarita");
    const long = slugify("word ".repeat(40));
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(slugify("!!!")).toBe(""); // callers fall back to "untitled" / "book"
  });

  it("stay unique and stable for the same input", () => {
    const items = ["It", "It", "It"];
    const run = () => [
      ...uniqueSlugs(
        items.map((title, i) => ({ title, i })),
        (item) => slugify(item.title),
        (item, attempt) => `${item.i}-${attempt}`,
      ).values(),
    ];
    expect(run()).toEqual(["it", "it-1-1", "it-2-1"]);
    expect(run()).toEqual(run());
  });
});

describe("demo data", () => {
  const { customers, orders } = buildDemoData(books, today);

  it("is the same for the same books and day", () => {
    expect(buildDemoData(books, today)).toEqual({ customers, orders });
  });

  it("has the planned number of customers and orders, all on example.com", () => {
    expect(customers).toHaveLength(CUSTOMER_COUNT);
    expect(orders).toHaveLength(ORDER_COUNT);
    expect(new Set(customers.map((c) => c.email)).size).toBe(CUSTOMER_COUNT);
    // Reserved domains only: example.com for demo people, .test for the demo account.
    for (const email of [...customers, ...orders].map((x) => x.email)) {
      expect(email).toMatch(/@example\.com$|@shelfwise\.test$/);
    }
    expect(customers[0]?.email).toBe("reader@shelfwise.test");
  });

  it("uses valid demo order numbers, all different", () => {
    expect(new Set(orders.map((o) => o.number)).size).toBe(ORDER_COUNT);
    for (const order of orders) {
      expect(orderNumberSchema.safeParse(order.number).success).toBe(true);
      expect(order.number).toMatch(DEMO_ORDER_NUMBER);
    }
  });

  it("adds up: subtotal = lines, total = subtotal + shipping, VAT inside the total", () => {
    for (const order of orders) {
      const lines = order.items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
      expect(order.subtotalCents).toBe(lines);
      expect(order.totalCents).toBe(order.subtotalCents + order.shippingCents);
      expect(order.vatCents).toBe(vatFromGross(order.totalCents));
      expect(order.items.every((item) => item.vatRateBps === 700)).toBe(true);
    }
  });

  it("dates orders in the past, mostly recent, with recent ones still open", () => {
    const ages = orders.map((o) => (today.getTime() - o.createdAt.getTime()) / 86_400_000);
    expect(ages.every((age) => age > -1)).toBe(true);
    expect(ages.filter((age) => age < 30).length).toBeGreaterThan(ORDER_COUNT / 3);
    const old = orders.filter((o) => today.getTime() - o.createdAt.getTime() > 30 * 86_400_000);
    expect(old.some((o) => o.status === "PENDING")).toBe(false);
  });
});

describe("demo reviews", () => {
  const { customers, orders } = buildDemoData(books, today);
  const reviews = buildReviews(books, orders, customers.length, today);
  const byIsbn = new Map(books.map((b) => [b.isbn, b]));

  it("come from about 30 hand-written templates in English and German", () => {
    expect(REVIEW_TEMPLATES.length).toBeGreaterThanOrEqual(28);
    expect(REVIEW_TEMPLATES.some((t) => t.language === "de")).toBe(true);
    expect(new Set(REVIEW_TEMPLATES.map((t) => t.rating)).size).toBeGreaterThanOrEqual(4);
  });

  it("are deterministic, one per customer and book, never in the future", () => {
    expect(buildReviews(books, orders, customers.length, today)).toEqual(reviews);
    const keys = reviews.map((r) => `${r.customer}|${r.isbn}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(reviews.every((r) => r.createdAt.getTime() <= today.getTime())).toBe(true);
    expect(reviews.length).toBeGreaterThan(10);
  });

  it("match the edition's language and the book's genre group", () => {
    const plotTalk = /ending|culprit|twists?\b|Täter|worldbuilding|chemistry/i;
    for (const review of reviews) {
      const template = REVIEW_TEMPLATES.find((t) => t.body === review.body)!;
      const target = byIsbn.get(review.isbn)!;
      expect(template.language).toBe(target.language);
      if (target.genre === "history") expect(review.body).not.toMatch(plotTalk);
    }
  });

  it("are verified exactly when the customer received the book", () => {
    const received = new Set(
      orders
        .filter(
          (o) =>
            o.customer !== null && ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(o.status),
        )
        .flatMap((o) => o.items.map((i) => `${o.customer}|${i.isbn}`)),
    );
    for (const review of reviews) {
      expect(review.verifiedPurchase).toBe(received.has(`${review.customer}|${review.isbn}`));
    }
    expect(reviews.some((r) => r.verifiedPurchase)).toBe(true);
    expect(reviews.some((r) => !r.verifiedPurchase)).toBe(true);
  });
});
