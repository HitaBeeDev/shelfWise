import type { EmbeddingService } from "../../../embeddings/embedding.service.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import { SIMILAR_LIMIT, SimilarBooksService } from "./similar-books.service.js";

describe("similar books", () => {
  const findFirst = vi.fn<(args: Prisma.ProductFindFirstArgs) => Promise<unknown>>();
  const findMany = vi.fn<(args: Prisma.ProductFindManyArgs) => Promise<unknown[]>>();
  const queryRaw = vi.fn<() => Promise<{ id: string; workId?: string }[]>>();
  const service = new SimilarBooksService(
    { product: { findFirst, findMany }, $queryRaw: queryRaw } as unknown as PrismaService,
    { model: "test-model" } as EmbeddingService,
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
