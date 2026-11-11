import type { Prisma } from "../../generated/prisma/client.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { AuthorsService } from "./authors.service.js";

describe("author page", () => {
  const findUnique = vi.fn<(args: Prisma.AuthorFindUniqueArgs) => Promise<unknown>>();
  const findMany = vi.fn<(args: Prisma.ProductFindManyArgs) => Promise<unknown[]>>();
  const service = new AuthorsService({
    author: { findUnique },
    product: { findMany },
  } as unknown as PrismaService);
  const author = { id: "a", slug: "ann", name: "Ann", openLibraryKey: null, bio: null };

  beforeEach(() => vi.resetAllMocks());

  it("404s for an unknown author without querying books", async () => {
    findUnique.mockResolvedValue(null);
    await expect(service.get("nobody")).rejects.toMatchObject({ status: 404 });
    expect(findMany).not.toHaveBeenCalled();
  });

  it("lists active books credited to the author, newest first", async () => {
    findUnique.mockResolvedValue(author);
    findMany.mockResolvedValue([
      {
        id: "p",
        slug: "book-p",
        workId: "w",
        title: "P",
        authorNames: "Ann",
        format: "PAPERBACK",
        language: "en",
        pages: 100,
        priceCents: 1000,
        stock: 0,
        coverId: null,
        ratingAvg: 0,
        ratingCount: 0,
        genre: { id: "g", slug: "fiction", name: "Fiction" },
        images: [],
      },
    ]);
    const result = await service.get("ann");
    expect(findMany.mock.calls[0]![0]).toMatchObject({
      where: { isActive: true, authors: { some: { authorId: "a" } } },
      orderBy: [{ publishedYear: "desc" }, { id: "asc" }],
    });
    expect(result).toMatchObject({ ...author, books: [{ id: "p", coverUrl: null }] });
  });
});
