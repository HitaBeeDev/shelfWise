import { adminBookListResponseSchema, inventoryResponseSchema } from "@shelfwise/shared";

import { setup } from "./admin-reads.fixture.js";

describe("admin read routes (database) · catalog", () => {
  const { get, tag, book, oldBook, isbn } = setup();

  describe("GET /admin/books", () => {
    const list = async (query: string) =>
      adminBookListResponseSchema.parse((await get(`books?${query}`).expect(200)).body);

    it("includes inactive books, filtered by `active`", async () => {
      const all = await list(`q=${tag}`);
      expect(all.items.map((b) => [b.id, b.isActive]).sort()).toEqual(
        [
          [book, true],
          [oldBook, false],
        ].sort(),
      );
      expect((await list(`q=${tag}&active=false`)).items.map((b) => b.id)).toEqual([oldBook]);
      expect((await list(`q=${tag}&active=true`)).items.map((b) => b.id)).toEqual([book]);
    });

    it("finds a book by its ISBN, with or without dashes", async () => {
      const dashed = `${isbn.slice(0, 3)}-${isbn.slice(3)}`;
      expect((await list(`q=${dashed}`)).items.map((b) => b.id)).toEqual([book]);
    });
  });

  describe("GET /admin/inventory", () => {
    /** Every row, page by page (the list isn't filterable by title). */
    const everyRow = async (query: string) => {
      const rows = [];
      for (let page = 1; ; page++) {
        const res = inventoryResponseSchema.parse(
          (await get(`inventory?${query}&limit=100&page=${page}`).expect(200)).body,
        );
        rows.push(...res.items);
        if (page >= res.pageInfo.totalPages) return rows;
      }
    };

    it("★ shows copies held by authorised orders, lowest stock first", async () => {
      // Parallel suites can change the catalog between two paginated requests.
      await vi.waitFor(
        async () => {
          const rows = await everyRow("lowStockOnly=false");
          const mine = rows.find((r) => r.id === book);
          expect(mine).toMatchObject({ stock: 2, lowStockThreshold: 5, reserved: 3, isbn });
          const stocks = rows.map((r) => r.stock);
          expect(stocks).toEqual([...stocks].sort((a, b) => a - b));
        },
        { timeout: 5_000 },
      );
    });

    it("lowStockOnly: active books at or below their threshold", async () => {
      const rows = await everyRow("lowStockOnly=true");
      expect(rows.some((r) => r.id === book)).toBe(true);
      expect(rows.some((r) => r.id === oldBook)).toBe(false); // inactive, not sold
      for (const row of rows) expect(row.stock).toBeLessThanOrEqual(row.lowStockThreshold);
    });
  });
});
