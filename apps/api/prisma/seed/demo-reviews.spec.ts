import { books, today } from "./demo-catalog.fixture.ts";
import { buildDemoData } from "./demo-data.ts";
import { REVIEW_TEMPLATES } from "./review-templates.ts";
import { buildReviews } from "./reviews.ts";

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
