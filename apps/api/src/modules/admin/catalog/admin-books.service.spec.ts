import { AUTHOR, WORK } from "./book-input.fixture.js";
import { catalogHarness } from "./catalog.fixture.js";

describe("admin books", () => {
  const { prisma, cache, books: service } = catalogHarness();

  it("404s for malformed or unknown ids without a database error", async () => {
    await expect(service.getBook("not-a-uuid")).rejects.toMatchObject({ status: 404 });
    await expect(service.deactivateBook("not-a-uuid")).rejects.toMatchObject({ status: 404 });
    prisma.product.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.deactivateBook(AUTHOR)).rejects.toMatchObject({ status: 404 });
    expect(prisma.product.updateMany).toHaveBeenCalledWith({
      where: { id: AUTHOR },
      data: { isActive: false },
    });
  });

  it("invalidates every tag a deactivated book appears under", async () => {
    prisma.product.updateMany.mockResolvedValue({ count: 1 });
    prisma.product.findUnique.mockResolvedValue({
      slug: "dune-paperback",
      workId: WORK,
      genre: { slug: "science-fiction", parent: { slug: "fiction" } },
      authors: [{ author: { slug: "frank-herbert" } }],
    });
    await service.deactivateBook(AUTHOR);
    expect(cache.invalidate).toHaveBeenCalledWith([
      "books",
      "genres",
      "book:dune-paperback",
      `work:${WORK}`,
      "genre:science-fiction",
      "genre:fiction",
      "author:frank-herbert",
    ]);
  });
});
