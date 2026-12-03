import { bookListQuerySchema } from "@shelfwise/shared";

import type { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import type { LiveCatalogService } from "../open-library/live-catalog.service.js";
import type { OpenLibraryProvider } from "../open-library/open-library.provider.js";
import { ProductsService, SIMILAR_LIMIT } from "./products.service.js";

/** Live discovery off: these tests are about the shop's own catalog (live-list.spec.ts). */
const offline = [
  { enabled: false } as LiveCatalogService,
  {} as OpenLibraryProvider,
  {} as CacheInvalidationService,
] as const;

describe("catalog listing", () => {
  const count = vi.fn<(args: Prisma.ProductCountArgs) => Promise<number>>();
  const findMany = vi.fn<(args: Prisma.ProductFindManyArgs) => Promise<never[]>>();
  const service = new ProductsService(
    { product: { count, findMany } } as unknown as PrismaService,
    {} as EmbeddingService,
    ...offline,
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

describe("book detail", () => {
  const findFirst = vi.fn<(args: Prisma.ProductFindFirstArgs) => Promise<unknown>>();
  const service = new ProductsService(
    { product: { findFirst } } as unknown as PrismaService,
    {} as EmbeddingService,
    ...offline,
  );
  const edition = (id: string) => ({
    id,
    slug: `book-${id}`,
    isbn: "9780000000002",
    format: "PAPERBACK",
    language: "en",
    priceCents: 1200,
    stock: 1,
    outOfPrint: false,
  });

  beforeEach(() => vi.resetAllMocks());

  it("looks up active books only and 404s otherwise", async () => {
    findFirst.mockResolvedValue(null);
    await expect(service.get("hidden")).rejects.toMatchObject({ status: 404 });
    expect(findFirst.mock.calls[0]![0].where).toEqual({ slug: "hidden", isActive: true });
  });

  it("returns the work and other editions without this one", async () => {
    const date = new Date("2026-01-02T03:04:05.000Z");
    findFirst.mockResolvedValue({
      ...edition("a"),
      workId: "w",
      title: "A",
      subtitle: null,
      description: "",
      pages: 100,
      publishedYear: 2000,
      publisher: "P",
      tags: [],
      coverId: null,
      readOnlineAccess: null,
      readOnlineUrl: null,
      editionFeatures: ["largePrint"],
      heightMm: 210,
      widthMm: 135,
      depthMm: 30,
      weightGrams: 480,
      readingAgeMin: null,
      tableOfContents: [
        { level: 0, label: "I", title: "An Unexpected Party", page: "1" },
        { level: 0, label: "II", title: "Roast Mutton", page: "25" },
      ],
      editorialReviews: [{ quote: "Gripping.", source: "The Guardian", url: null }],
      authorNames: "X",
      ratingAvg: 0,
      ratingCount: 0,
      genre: { id: "g", slug: "fiction", name: "Fiction" },
      authors: [],
      createdAt: date,
      updatedAt: date,
      images: [{ url: "https://example.com/c.jpg" }],
      work: {
        id: "w",
        title: "W",
        openLibraryKey: null,
        firstPublishedYear: null,
        awards: [{ name: "Hugo Award for Best Novel", result: "won", year: 1986 }],
        editions: [edition("a"), edition("b")],
      },
    });
    const book = await service.get("book-a");
    expect(book).toMatchObject({
      id: "a",
      coverUrl: "https://example.com/c.jpg",
      createdAt: "2026-01-02T03:04:05.000Z",
      work: { id: "w", title: "W", openLibraryKey: null, firstPublishedYear: null },
      otherEditions: [edition("b")],
      // Edition details: the three size columns become one object (CHECKLIST 25.1).
      editionFeatures: ["largePrint"],
      dimensions: { heightMm: 210, widthMm: 135, depthMm: 30 },
      weightGrams: 480,
      readingAgeMin: null,
      tableOfContents: [
        { level: 0, label: "I", title: "An Unexpected Party", page: "1" },
        { level: 0, label: "II", title: "Roast Mutton", page: "25" },
      ],
      editorialReviews: [{ quote: "Gripping.", source: "The Guardian", url: null }],
      // The work's awards, on the book (CHECKLIST 25.1); not inside `work`.
      awards: [{ name: "Hugo Award for Best Novel", result: "won", year: 1986 }],
    });
    expect(book.work).not.toHaveProperty("awards");
    expect(book).not.toHaveProperty("heightMm");
    expect(book).not.toHaveProperty("images");
    expect(book.work).not.toHaveProperty("editions");
  });
});

describe("similar books", () => {
  const findFirst = vi.fn<(args: Prisma.ProductFindFirstArgs) => Promise<unknown>>();
  const findMany = vi.fn<(args: Prisma.ProductFindManyArgs) => Promise<unknown[]>>();
  const queryRaw = vi.fn<() => Promise<{ id: string; workId?: string }[]>>();
  const service = new ProductsService(
    { product: { findFirst, findMany }, $queryRaw: queryRaw } as unknown as PrismaService,
    { model: "test-model" } as EmbeddingService,
    ...offline,
  );
  const base = { id: "a", workId: "w", genreId: "g", tags: ["x"], language: "en" };
  const summary = (id: string) => ({
    id,
    slug: `book-${id}`,
    workId: `w-${id}`,
    title: id,
    authorNames: "X",
    format: "PAPERBACK",
    language: "en",
    pages: 100,
    priceCents: 1000,
    stock: 1,
    coverId: null,
    ratingAvg: 0,
    ratingCount: 0,
    genre: { id: "g", slug: "fiction", name: "Fiction" },
    images: [],
  });

  beforeEach(() => vi.resetAllMocks());

  it("404s for unknown or inactive books", async () => {
    findFirst.mockResolvedValue(null);
    await expect(service.similar("hidden")).rejects.toMatchObject({ status: 404 });
    expect(findFirst.mock.calls[0]![0].where).toEqual({ slug: "hidden", isActive: true });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it("puts the embedding neighbours first, then fills up by genre and tags", async () => {
    findFirst.mockResolvedValue(base);
    queryRaw
      .mockResolvedValueOnce([{ id: "c", workId: "wc" }])
      .mockResolvedValueOnce([{ id: "b" }]);
    findMany.mockResolvedValue([summary("b"), summary("c")]);
    const result = await service.similar("book-a");
    expect(result.items.map((p) => p.id)).toEqual(["c", "b"]);
    expect(queryRaw).toHaveBeenCalledTimes(2);
  });

  it("skips the genre and tags query when the neighbours fill the list", async () => {
    findFirst.mockResolvedValue(base);
    const ids = Array.from({ length: SIMILAR_LIMIT }, (_, i) => `n${i}`);
    queryRaw.mockResolvedValueOnce(ids.map((id) => ({ id, workId: `w-${id}` })));
    findMany.mockResolvedValue(ids.map(summary));
    expect((await service.similar("book-a")).items).toHaveLength(SIMILAR_LIMIT);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("skips the summary query when nothing is similar", async () => {
    findFirst.mockResolvedValue({ ...base, tags: [] });
    queryRaw.mockResolvedValue([]);
    expect(await service.similar("book-a")).toEqual({ items: [] });
    expect(findMany).not.toHaveBeenCalled();
  });
});
