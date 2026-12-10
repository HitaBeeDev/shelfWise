import { AUTHOR, fieldErrors, input, WORK } from "./book-input.fixture.js";
import { catalogHarness } from "./catalog.fixture.js";

describe("admin book editor", () => {
  const { tx, embeddings, editor: service } = catalogHarness();

  it("409s on a taken ISBN with the error under the isbn field", async () => {
    tx.product.findUnique.mockResolvedValueOnce({ id: "other" });
    const error = await service.createBook(input).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 409 });
    expect(fieldErrors(error)).toEqual({ isbn: ["A book with this ISBN already exists."] });
    expect(tx.product.create).not.toHaveBeenCalled();
  });

  it.each([
    ["unknown genre", () => tx.genre.findUnique.mockResolvedValue(null), "genreId"],
    ["unknown author", () => tx.author.findMany.mockResolvedValue([]), "authors"],
    ["unknown work", () => tx.work.findUnique.mockResolvedValue(null), "work"],
  ])("400s on %s", async (_name, arrange, field) => {
    arrange();
    const error = await service.createBook(input).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 400 });
    expect(Object.keys(fieldErrors(error))).toEqual([field]);
  });

  it("400s when an author has the same role twice", async () => {
    const error = await service
      .createBook({ ...input, authors: [input.authors[0]!, input.authors[0]!] })
      .catch((e: unknown) => e);
    expect(fieldErrors(error)).toHaveProperty("authors");
  });

  it("builds slug, credits and authorNames, then falls back to the ISBN suffix", async () => {
    tx.product.findUnique
      .mockResolvedValueOnce(null) // isbn free
      .mockResolvedValueOnce({ id: "taken" }) // naokos-laecheln-paperback taken
      .mockResolvedValueOnce(null);
    await service.createBook(input).catch(() => undefined);
    expect(embeddings.enqueueIfChanged).toHaveBeenCalledWith(["new"]);
    const data = tx.product.create.mock.calls[0]![0].data;
    expect(data).toMatchObject({
      slug: "naokos-laecheln-paperback-0002",
      workId: WORK,
      authorNames: "Haruki Murakami",
      authors: { create: [{ authorId: AUTHOR, role: "AUTHOR", position: 0 }] },
      lowStockThreshold: 2,
    });
    expect(data).not.toHaveProperty("images");
  });

  it("creates a new work when given a title", async () => {
    tx.work.create.mockResolvedValue({ id: "w2" });
    await service
      .createBook({ ...input, work: { title: "Noruwei no mori" } })
      .catch(() => undefined);
    expect(tx.work.create).toHaveBeenCalledWith({
      data: { title: "Noruwei no mori" },
      select: { id: true },
    });
    expect(tx.product.create.mock.calls[0]![0].data.workId).toBe("w2");
  });
});
