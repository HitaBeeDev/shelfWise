import type { BookInput } from "@shelfwise/shared";

import type { CacheInvalidationService } from "../../cache/cache-invalidation.service.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import type { EmbeddingsQueue } from "../../queues/embeddings.queue.js";
import type { InventoryQueue } from "../../queues/inventory.queue.js";
import { AdminCatalogService } from "./admin-catalog.service.js";

const AUTHOR = "0190a000-0000-7000-8000-000000000001";
const GENRE = "0190a000-0000-7000-8000-000000000002";
const WORK = "0190a000-0000-7000-8000-000000000003";

const input: BookInput = {
  isbn: "9780000000002",
  work: { id: WORK },
  title: "Naokos Lächeln",
  subtitle: null,
  description: "A description.",
  authors: [{ authorId: AUTHOR, role: "AUTHOR" }],
  format: "PAPERBACK",
  pages: 300,
  language: "de",
  publishedYear: 2001,
  publisher: "P",
  genreId: GENRE,
  tags: [],
  priceCents: 1200,
  stock: 3,
  lowStockThreshold: 2,
  isActive: true,
  outOfPrint: false,
  editionFeatures: [],
  dimensions: null,
  weightGrams: null,
  readingAgeMin: null,
  editorialReviews: [],
  coverId: null,
  customCover: null,
};

describe("admin catalog writes", () => {
  type Create = (args: { data: Record<string, unknown> }) => Promise<unknown>;

  const tx = {
    product: { findUnique: vi.fn(), create: vi.fn<Create>() },
    genre: { findUnique: vi.fn() },
    author: { findMany: vi.fn() },
    work: { findUnique: vi.fn(), create: vi.fn() },
  };
  const prisma = {
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    product: { findUnique: vi.fn(), updateMany: vi.fn() },
    author: { findUnique: vi.fn(), create: vi.fn<Create>() },
  };
  const cache = { invalidate: vi.fn() };
  const embeddings = { enqueueIfChanged: vi.fn() };
  const inventory = { enqueueStockCheck: vi.fn() };
  const service = new AdminCatalogService(
    prisma as unknown as PrismaService,
    cache as unknown as CacheInvalidationService,
    embeddings as unknown as EmbeddingsQueue,
    inventory as unknown as InventoryQueue,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    tx.product.findUnique.mockResolvedValue(null);
    tx.genre.findUnique.mockResolvedValue({ id: GENRE });
    tx.author.findMany.mockResolvedValue([{ id: AUTHOR, name: "Haruki Murakami" }]);
    tx.work.findUnique.mockResolvedValue({ id: WORK });
    tx.product.create.mockResolvedValue({ id: "new" });
    // getBook after the write: not under test here.
    prisma.product.findUnique.mockResolvedValue(null);
  });

  const fieldErrors = (error: unknown) =>
    (
      error as { getResponse(): { details: { fieldErrors: Record<string, string[]> } } }
    ).getResponse().details.fieldErrors;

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

  it("numbers author slugs when the name is taken", async () => {
    prisma.author.findUnique.mockResolvedValueOnce({ id: "a" }).mockResolvedValueOnce(null);
    prisma.author.create.mockResolvedValue({});
    await service.createAuthor({ name: "Anna Müller", bio: null });
    expect(prisma.author.create.mock.calls[0]![0].data.slug).toBe("anna-mueller-2");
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
