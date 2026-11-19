import {
  contract,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  pageInfoSchema,
  pageQuerySchema,
} from "@shelfwise/shared";
import { z } from "zod";

import { findPage, pageInfoFor, pageWindow } from "./pagination.js";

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
      "admin.specialOrders.list",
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

describe("page helpers", () => {
  it("turns a page into Prisma's skip/take", () => {
    expect(pageWindow({ page: 1, limit: 24 })).toEqual({ skip: 0, take: 24 });
    expect(pageWindow({ page: 3, limit: 10 })).toEqual({ skip: 20, take: 10 });
  });

  it("counts pages, a partial last page included", () => {
    expect(pageInfoFor({ page: 1, limit: 10 }, 0)).toEqual({
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 0,
    });
    expect(pageInfoFor({ page: 2, limit: 10 }, 21).totalPages).toBe(3);
    expect(pageInfoFor({ page: 1, limit: 10 }, 20).totalPages).toBe(2);
  });

  const rows = Array.from({ length: 25 }, (_, i) => i + 1);
  const source = () => ({
    count: vi.fn(() => Promise.resolve(rows.length)),
    fetch: vi.fn(({ skip, take }: { skip: number; take: number }) =>
      Promise.resolve(rows.slice(skip, skip + take)),
    ),
  });

  it("returns a page in the contract's shape", async () => {
    const page = await findPage({ page: 3, limit: 10 }, source());
    expect(page).toEqual({
      items: [21, 22, 23, 24, 25],
      pageInfo: { page: 3, limit: 10, totalItems: 25, totalPages: 3 },
    });
    expect(pageInfoSchema.parse(page.pageInfo)).toEqual(page.pageInfo);
  });

  it("answers a page past the end with no items and the real totals, without fetching", async () => {
    for (const page of [4, 1e20]) {
      const s = source();
      expect(await findPage({ page, limit: 10 }, s)).toEqual({
        items: [],
        pageInfo: { page, limit: 10, totalItems: 25, totalPages: 3 },
      });
      expect(s.fetch).not.toHaveBeenCalled();
    }
  });

  it("doesn't fetch an empty list", async () => {
    const s = {
      count: vi.fn(() => Promise.resolve(0)),
      fetch: vi.fn(() => Promise.resolve([] as number[])),
    };
    expect((await findPage({ page: 1, limit: 24 }, s)).items).toEqual([]);
    expect(s.fetch).not.toHaveBeenCalled();
  });
});
