import { readdirSync, readFileSync } from "node:fs";

import {
  addCartItemInputSchema,
  checkoutInputSchema,
  contract,
  updateCartItemInputSchema,
} from "@shelfwise/shared";
import { z } from "zod";

/*
 * Fixed book prices (DECISIONS D6) are enforced by structure: there's nowhere to store a
 * lower price and no request can carry one. Checkout prices lines from Product.priceCents,
 * so a discount or client-sent price would need a new field, and this test fails on one.
 */

const PRICE_LOWERING = /sale|discount|coupon|promo|voucher|rebate|markdown|compare.?at|was.?price/i;
const PRICE_LIKE = /price|cents|total|amount|discount|coupon|promo|voucher|rebate/i;

/**
 * The admin sets list prices (a publisher price change is legal). Promo codes only reach
 * shipping, capped in code and by `orders_shipping_discount_check`. A gift card's face
 * value is a means of payment, never a book price.
 */
const ALLOWED_PRICE_FIELDS: Record<string, string[]> = {
  "admin.books.create": ["priceCents"],
  "admin.books.update": ["priceCents"],
  "checkout.create": ["promoCode"],
  "checkout.quote": ["promoCode"],
  "giftCards.purchase": ["amountCents"],
};

/** Nothing on Product or OrderItem may match. */
const ALLOWED_PRICE_COLUMNS = ["Order.promoCode", "Order.shippingDiscountCents"];

function propertyNames(node: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(node)) for (const item of node) propertyNames(item, out);
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      if (key === "properties" && value && typeof value === "object") {
        for (const name of Object.keys(value as object)) out.add(name);
      }
      propertyNames(value, out);
    }
  }
  return out;
}

function prismaFields(): Map<string, string[]> {
  const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
  const models = new Map<string, string[]>();
  for (const [, name, body] of schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
    const fields = [...body!.matchAll(/^ {2}(\w+)\s/gm)].map((m) => m[1]!);
    models.set(name!, fields);
  }
  return models;
}

describe("fixed book prices (Buchpreisbindung)", () => {
  it("has no column that could hold a lower or sale price", () => {
    const models = prismaFields();
    expect(models.get("Product")).toContain("priceCents");
    const offenders = [...models]
      .flatMap(([model, fields]) =>
        fields.filter((f) => PRICE_LOWERING.test(f)).map((f) => `${model}.${f}`),
      )
      .filter((field) => !ALLOWED_PRICE_COLUMNS.includes(field));
    expect(offenders).toEqual([]);
  });

  it("caps a promo discount at the shipping price, in the database too", () => {
    const dir = new URL("../../prisma/migrations/", import.meta.url);
    const sql = readdirSync(dir)
      .sort()
      .map((m) => {
        try {
          return readFileSync(new URL(`${m}/migration.sql`, dir), "utf8");
        } catch {
          return "";
        }
      })
      .join("\n");
    expect(sql).toMatch(
      /"orders_shipping_discount_check"\s+CHECK \("shipping_discount_cents" BETWEEN 0 AND "shipping_cents"\)/,
    );
  });

  it("never lets the database store a free book", () => {
    const dir = new URL("../../prisma/migrations/", import.meta.url);
    const sql = readdirSync(dir)
      .sort()
      .map((m) => {
        try {
          return readFileSync(new URL(`${m}/migration.sql`, dir), "utf8");
        } catch {
          return "";
        }
      })
      .join("\n");
    const checks = [...sql.matchAll(/"products_price_cents_check" CHECK \(([^;]+)\);/g)];
    expect(checks.at(-1)?.[1]).toBe('"price_cents" > 0');
  });

  it("accepts no price, total or discount in any request body except the admin list price", () => {
    const found: Record<string, string[]> = {};
    for (const [name, endpoint] of Object.entries(contract)) {
      const body = (endpoint as { body?: z.ZodType }).body;
      if (!body) continue;
      const jsonSchema = z.toJSONSchema(body, { io: "input", unrepresentable: "any" });
      const fields = [...propertyNames(jsonSchema)].filter((f) => PRICE_LIKE.test(f));
      if (fields.length > 0) found[name] = fields.sort();
    }
    expect(found).toEqual(ALLOWED_PRICE_FIELDS);
  });

  it("drops a price a shopper slips into the cart or checkout body", () => {
    const cart = addCartItemInputSchema.parse({ productId: "p", priceCents: 1, discount: 50 });
    expect(cart).toEqual({ productId: "p", quantity: 1 });
    const line = updateCartItemInputSchema.parse({ quantity: 2, unitPriceCents: 1, totalCents: 2 });
    expect(line).toEqual({ quantity: 2 });
    const checkout = checkoutInputSchema.safeParse({ totalCents: 1, couponCode: "FREE" });
    expect(checkout.success).toBe(false);
    if (!checkout.success) {
      const paths = checkout.error.issues.map((i) => i.path.join("."));
      expect(paths.some((p) => /total|coupon/i.test(p))).toBe(false);
    }
  });
});
