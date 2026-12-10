import { orderNumberSchema, vatFromGross } from "@shelfwise/shared";

import { books, today } from "./demo-catalog.fixture.ts";
import { buildDemoData } from "./demo-data.ts";
import { CUSTOMER_COUNT, DEMO_ORDER_NUMBER, ORDER_COUNT } from "./demo-history.ts";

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
