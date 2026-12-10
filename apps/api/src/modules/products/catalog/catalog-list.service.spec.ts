import { bookListQuerySchema } from "@shelfwise/shared";

import type { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import type { LiveCatalogService } from "../../open-library/live-catalog.service.js";
import { CatalogListService } from "./catalog-list.service.js";
import type { LiveBookList } from "./live-book-list.service.js";
import { ShopBookList } from "./shop-book-list.service.js";

describe("catalog listing", () => {
  const count = vi.fn<(args: Prisma.ProductCountArgs) => Promise<number>>();
  const findMany = vi.fn<(args: Prisma.ProductFindManyArgs) => Promise<never[]>>();
  const prisma = { product: { count, findMany } } as unknown as PrismaService;
  // Live discovery off: these tests are about the shop's own catalog (live-list.spec.ts).
  const service = new CatalogListService(
    prisma,
    { enabled: false } as LiveCatalogService,
    {} as LiveBookList,
    new ShopBookList(prisma),
  );

  beforeEach(() => {
    vi.resetAllMocks();
    count.mockResolvedValue(3);
    findMany.mockResolvedValue([]);
  });

  it("combines filters and uses the same predicate for totals and items", async () => {
    await service.list(
      bookListQuerySchema.parse({
        genre: "fiction",
        author: "test-author",
        priceMinCents: "1000",
        priceMaxCents: "2000",
        pagesMin: "100",
        pagesMax: "300",
        publishedAfter: "2000",
        publishedBefore: "2026",
        format: "PAPERBACK",
        language: "de",
        tag: "winter",
        ratingMin: "4.5",
      }),
    );
    const where = count.mock.calls[0]![0].where;
    expect(where).toEqual({
      isActive: true,
      stock: { gt: 0 },
      genre: { OR: [{ slug: "fiction" }, { parent: { slug: "fiction" } }] },
      authors: { some: { author: { slug: "test-author" } } },
      priceCents: { gte: 1000, lte: 2000 },
      pages: { gte: 100, lte: 300 },
      publishedYear: { gte: 2000, lte: 2026 },
      format: "PAPERBACK",
      language: "de",
      tags: { has: "winter" },
      ratingAvg: { gte: 4.5 },
    });
    expect(findMany.mock.calls[0]![0].where).toBe(where);
  });

  it("includes unavailable editions only when explicitly requested", async () => {
    await service.list(bookListQuerySchema.parse({ inStock: "false" }));
    expect(count.mock.calls[0]![0].where).not.toHaveProperty("stock");
    expect(count.mock.calls[0]![0].where?.isActive).toBe(true);
  });

  it.each([
    ["relevance", { ratingCount: "desc" }],
    ["price_asc", { priceCents: "asc" }],
    ["price_desc", { priceCents: "desc" }],
    ["newest", { publishedYear: "desc" }],
    ["rating", { ratingAvg: "desc" }],
  ])("sorts %s with a unique tie breaker", async (sort, order) => {
    const result = await service.list(bookListQuerySchema.parse({ sort, page: "2", limit: "1" }));
    expect(findMany.mock.calls[0]![0]).toMatchObject({
      orderBy: [order, { id: "asc" }],
      skip: 1,
      take: 1,
    });
    expect(result.pageInfo).toEqual({ page: 2, limit: 1, totalItems: 3, totalPages: 3 });
  });

  it("returns empty pages without issuing an oversized database offset", async () => {
    const result = await service.list(bookListQuerySchema.parse({ page: Number.MAX_SAFE_INTEGER }));
    expect(result.items).toEqual([]);
    expect(result.pageInfo.totalItems).toBe(3);
    expect(findMany).not.toHaveBeenCalled();
  });
});
