import type { Mock } from "vitest";

import type { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import type { EmbeddingsQueue } from "../../../queues/embeddings.queue.js";
import type { InventoryQueue } from "../../../queues/inventory.queue.js";
import { AdminAuthorsService } from "./admin-authors.service.js";
import { AdminBookEditor } from "./admin-book-editor.service.js";
import { AdminBooksService } from "./admin-books.service.js";
import { AUTHOR, GENRE, WORK } from "./book-input.fixture.js";

type Create = (args: { data: Record<string, unknown> }) => Promise<unknown>;

export interface CatalogHarness {
  tx: {
    product: { findUnique: Mock; create: Mock<Create> };
    genre: { findUnique: Mock };
    author: { findMany: Mock };
    work: { findUnique: Mock; create: Mock };
  };
  prisma: {
    $transaction: Mock;
    product: { findUnique: Mock; updateMany: Mock };
    author: { findUnique: Mock; create: Mock<Create> };
  };
  cache: { invalidate: Mock };
  embeddings: { enqueueIfChanged: Mock };
  books: AdminBooksService;
  editor: AdminBookEditor;
  authors: AdminAuthorsService;
}

/** The admin catalog services over mocked storage; every lookup finds what the form names. */
export function catalogHarness(): CatalogHarness {
  const tx: CatalogHarness["tx"] = {
    product: { findUnique: vi.fn(), create: vi.fn<Create>() },
    genre: { findUnique: vi.fn() },
    author: { findMany: vi.fn() },
    work: { findUnique: vi.fn(), create: vi.fn() },
  };
  const prisma: CatalogHarness["prisma"] = {
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    product: { findUnique: vi.fn(), updateMany: vi.fn() },
    author: { findUnique: vi.fn(), create: vi.fn<Create>() },
  };
  const cache = { invalidate: vi.fn() };
  const embeddings = { enqueueIfChanged: vi.fn() };
  const inventory = { enqueueStockCheck: vi.fn() };
  const db = prisma as unknown as PrismaService;
  const invalidation = cache as unknown as CacheInvalidationService;
  const queue = embeddings as unknown as EmbeddingsQueue;
  const stock = inventory as unknown as InventoryQueue;
  const books = new AdminBooksService(db, invalidation, stock);
  const editor = new AdminBookEditor(db, books, invalidation, queue, stock);
  const authors = new AdminAuthorsService(db, invalidation, queue);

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

  return { tx, prisma, cache, embeddings, books, editor, authors };
}
