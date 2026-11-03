import type { BookSeed } from "@shelfwise/shared";
import { orderNumberSchema, vatFromGross } from "@shelfwise/shared";

import { buildDemoData, CUSTOMER_COUNT, DEMO_ORDER_NUMBER, ORDER_COUNT } from "./demo-data.ts";
import { GENRES } from "./genres.ts";
import { slugify, uniqueSlugs } from "./slugs.ts";

const book = (isbn: string, priceCents: number): BookSeed =>
  ({
    isbn,
    title: `Book ${isbn}`,
    authors: [{ name: "A. Writer", openLibraryKey: null, role: "AUTHOR" }],
    format: "PAPERBACK",
    priceCents,
  }) as BookSeed;

const books = Array.from({ length: 20 }, (_, i) => book(String(9780000000000 + i), 800 + i * 37));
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
    for (const email of [...customers, ...orders].map((x) => x.email)) {
      expect(email).toMatch(/@example\.com$/);
    }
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
