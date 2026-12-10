import {
  contract,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  pageInfoSchema,
  pageQuerySchema,
} from "@shelfwise/shared";
import { z } from "zod";

const endpoints = Object.entries<(typeof contract)[keyof typeof contract]>(contract);

const shapeOf = (schema: unknown) =>
  schema instanceof z.ZodObject ? (schema.shape as Record<string, unknown>) : undefined;

const takesPage = (def: (typeof endpoints)[number][1]) =>
  "query" in def && shapeOf(def.query)?.page !== undefined;
const returnsPage = (def: (typeof endpoints)[number][1]) =>
  shapeOf(def.response)?.pageInfo !== undefined;

describe("pagination convention, across the whole contract", () => {
  const paginated = endpoints.filter(([, def]) => takesPage(def) || returnsPage(def));

  it("covers the contract's lists", () => {
    expect(paginated.map(([name]) => name).sort()).toEqual([
      "admin.books.list",
      "admin.customers.list",
      "admin.inventory.list",
      "admin.orders.list",
      "books.list",
      "books.reviews",
      "orders.list",
      "search.query",
    ]);
  });

  it.each(paginated)("%s takes page/limit and answers { items, pageInfo }", (_, def) => {
    const query = shapeOf("query" in def ? def.query : undefined);
    const response = shapeOf(def.response);
    // The shared schemas themselves, not look-alikes: same default, same max, everywhere.
    expect(query?.page).toBe(pageQuerySchema.shape.page);
    expect(query?.limit).toBe(pageQuerySchema.shape.limit);
    expect(response?.pageInfo).toBe(pageInfoSchema);
    expect(response?.items).toBeInstanceOf(z.ZodArray);
    expect(def.method).toBe("GET");
  });

  it("caps limit at 100 and defaults to 24", () => {
    expect(MAX_PAGE_SIZE).toBe(100);
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, limit: DEFAULT_PAGE_SIZE });
    expect(pageQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    expect(pageQuerySchema.safeParse({ page: "0" }).success).toBe(false);
  });
});
