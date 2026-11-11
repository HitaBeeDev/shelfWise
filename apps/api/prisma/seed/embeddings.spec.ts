import { buildBookDocument, contentHash } from "../../src/embeddings/book-document.js";
import { EMBEDDING_MODEL_KEY } from "../../src/embeddings/model-id.js";
import type { PrismaClient } from "../../src/generated/prisma/client.js";
import { seedEmbeddings } from "./embeddings.js";

const model = vi.hoisted(() => ({ loadEmbedder: vi.fn() }));
vi.mock("../../src/embeddings/embedding-model.ts", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadEmbedder: model.loadEmbedder,
}));

const book = (id: string, title: string) => ({
  id,
  title,
  subtitle: null,
  authorNames: "A",
  tags: [],
  description: "D.",
});
const hashOf = (b: ReturnType<typeof book>) => contentHash(buildBookDocument(b));

describe("seedEmbeddings", () => {
  const books = [book("p1", "One"), book("p2", "Two")];
  const prisma = {
    product: { findMany: vi.fn().mockResolvedValue(books) },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
  };

  beforeEach(() => vi.clearAllMocks());

  it("doesn't even load the model when every book is unchanged", async () => {
    prisma.$queryRaw.mockResolvedValue(
      books.map((b) => ({ product_id: b.id, model: EMBEDDING_MODEL_KEY, content_hash: hashOf(b) })),
    );
    expect(await seedEmbeddings(prisma as unknown as PrismaClient)).toEqual({
      embedded: 0,
      unchanged: 2,
    });
    expect(model.loadEmbedder).not.toHaveBeenCalled();
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
  });

  it("embeds and writes only the changed books", async () => {
    prisma.$queryRaw.mockResolvedValue([
      { product_id: "p1", model: EMBEDDING_MODEL_KEY, content_hash: hashOf(books[0]!) },
      { product_id: "p2", model: EMBEDDING_MODEL_KEY, content_hash: "stale" },
    ]);
    const embed = vi.fn((texts: string[]) =>
      Promise.resolve(texts.map(() => Array<number>(384).fill(0))),
    );
    model.loadEmbedder.mockResolvedValue(embed);
    expect(await seedEmbeddings(prisma as unknown as PrismaClient)).toEqual({
      embedded: 1,
      unchanged: 1,
    });
    expect(embed).toHaveBeenCalledWith([buildBookDocument(books[1]!)]);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
    // Tagged template: [sql parts, ...values]. The model key and hash are stored with the
    // vector, so a later model change (or limit change) is seen as stale.
    const values = prisma.$executeRaw.mock.calls[0]!.slice(1) as unknown[];
    expect(values).toEqual(
      expect.arrayContaining(["p2", EMBEDDING_MODEL_KEY, hashOf(books[1]!)]) as unknown[],
    );
  });
});
