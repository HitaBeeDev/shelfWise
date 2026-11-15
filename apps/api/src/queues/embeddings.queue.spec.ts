import type { AppConfig } from "../config/config.module.js";
import { buildBookDocument, contentHash } from "../embeddings/book-document.js";
import type { EmbeddingService } from "../embeddings/embedding.service.js";
import { EMBEDDING_MODEL_KEY } from "../embeddings/model-id.js";
import type { PrismaService } from "../prisma/prisma.service.js";
import {
  EMBED_BOOK_JOB,
  EMBEDDINGS_QUEUE,
  EmbeddingsQueue,
  embedJobId,
} from "./embeddings.queue.js";

const bull = vi.hoisted(() => ({
  ctor: vi.fn(),
  addBulk: vi.fn(),
  close: vi.fn(),
}));

vi.mock("bullmq", () => ({
  Queue: class {
    constructor(...args: unknown[]) {
      bull.ctor(...args);
    }
    name = "embeddings";
    addBulk = bull.addBulk;
    close = bull.close;
    getBackend = () => ({ client: Promise.resolve({ status: "ready" }) });
  },
}));

const book = {
  id: "0190a000-0000-7000-8000-000000000001",
  title: "Dune",
  subtitle: null,
  authorNames: "Frank Herbert",
  tags: ["desert planet", "politics"],
  description: "A boy and a desert planet.",
};
const hash = contentHash(buildBookDocument(book));

describe("embeddings queue producer", () => {
  const findMany = vi.fn();
  const make = () =>
    new EmbeddingsQueue(
      { product: { findMany } } as unknown as PrismaService,
      { env: { REDIS_URL: "redis://localhost:6379" } } as AppConfig,
      { model: EMBEDDING_MODEL_KEY } as EmbeddingService,
    );

  beforeEach(() => vi.clearAllMocks());

  it("queues a book with no vector yet, with a deterministic id and retries", async () => {
    findMany.mockResolvedValue([{ ...book, embedding: null }]);
    const queue = make();
    expect(await queue.enqueueIfChanged([book.id, book.id])).toEqual([book.id]);
    expect(findMany.mock.calls[0]![0]).toMatchObject({ where: { id: { in: [book.id] } } });
    expect(bull.ctor).toHaveBeenCalledWith(
      EMBEDDINGS_QUEUE,
      expect.objectContaining({
        connection: { url: "redis://localhost:6379" },
        defaultJobOptions: expect.objectContaining({ attempts: 5, removeOnFail: false }) as object,
      }),
    );
    expect(bull.addBulk).toHaveBeenCalledWith([
      {
        name: EMBED_BOOK_JOB,
        data: { productId: book.id, contentHash: hash },
        opts: { jobId: embedJobId(book.id, hash) },
      },
    ]);
    expect(embedJobId(book.id, hash)).not.toContain(":");
  });

  it("skips books whose text and model are unchanged", async () => {
    findMany.mockResolvedValue([
      { ...book, embedding: { contentHash: hash, model: EMBEDDING_MODEL_KEY } },
    ]);
    expect(await make().enqueueIfChanged([book.id])).toEqual([]);
    expect(bull.ctor).not.toHaveBeenCalled(); // no Redis connection opened for nothing
  });

  it.each([
    ["the text changed", { contentHash: "0".repeat(64), model: EMBEDDING_MODEL_KEY }],
    ["the vector came from another model", { contentHash: hash, model: "old/model" }],
  ])("re-queues when %s", async (_why, embedding) => {
    findMany.mockResolvedValue([{ ...book, embedding }]);
    expect(await make().enqueueIfChanged([book.id])).toEqual([book.id]);
  });

  it("does nothing for no ids and never throws", async () => {
    expect(await make().enqueueIfChanged([])).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
    findMany.mockResolvedValue([{ ...book, embedding: null }]);
    bull.addBulk.mockRejectedValue(Object.assign(new Error("down"), { code: "ECONNREFUSED" }));
    expect(await make().enqueueIfChanged([book.id])).toEqual([]);
  });

  it("closes the queue on shutdown only if it was opened", async () => {
    const idle = make();
    await idle.onModuleDestroy();
    expect(bull.close).not.toHaveBeenCalled();
  });
});
