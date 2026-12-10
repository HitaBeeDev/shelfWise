import { AUTHOR } from "./book-input.fixture.js";
import { catalogHarness } from "./catalog.fixture.js";

describe("admin authors", () => {
  const { prisma, cache, embeddings, authors: service } = catalogHarness();

  it("numbers author slugs when the name is taken", async () => {
    prisma.author.findUnique.mockResolvedValueOnce({ id: "a" }).mockResolvedValueOnce(null);
    prisma.author.create.mockResolvedValue({});
    await service.createAuthor({ name: "Anna Müller", bio: null });
    expect(prisma.author.create.mock.calls[0]![0].data.slug).toBe("anna-mueller-2");
  });

  it("refreshes author pages and book lists when an author is renamed", async () => {
    const author = { id: AUTHOR, slug: "anna", name: "Anna B", openLibraryKey: null, bio: null };
    const authorTx = {
      author: {
        findUnique: vi.fn().mockResolvedValue({ name: "Anna" }),
        update: vi.fn().mockResolvedValue(author),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([{ id: "p1", authors: [] }]),
        update: vi.fn(),
      },
    };
    prisma.$transaction.mockImplementationOnce((fn: (t: never) => unknown) =>
      fn(authorTx as never),
    );
    await service.updateAuthor(AUTHOR, { name: "Anna B" });
    expect(cache.invalidate).toHaveBeenCalledWith(["author:anna", "books"]);
    expect(embeddings.enqueueIfChanged).toHaveBeenCalledWith(["p1"]);
  });
});
