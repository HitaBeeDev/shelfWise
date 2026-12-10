import { readdirSync, readFileSync } from "node:fs";

/*
 * Fixed book prices (DECISIONS D6) are enforced by structure: there's nowhere to store a
 * lower price and no request can carry one. Checkout prices lines from Product.priceCents,
 * so a discount or client-sent price would need a new field, and this test fails on one.
 */

const PRICE_LOWERING = /sale|discount|coupon|promo|voucher|rebate|markdown|compare.?at|was.?price/i;
/** Nothing on Product or OrderItem may match. */
const ALLOWED_PRICE_COLUMNS = ["Order.promoCode", "Order.shippingDiscountCents"];

function prismaFields(): Map<string, string[]> {
  const dir = new URL("../../prisma/models/", import.meta.url);
  const schema = readdirSync(dir)
    .filter((name) => name.endsWith(".prisma"))
    .map((name) => readFileSync(new URL(name, dir), "utf8"))
    .join("\n");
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
});
