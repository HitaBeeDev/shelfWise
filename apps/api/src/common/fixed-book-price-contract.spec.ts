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

describe("fixed book prices in the API contract", () => {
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
