import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { EmbeddingService } from "../embeddings/embedding.service.js";
import { booksToEmbed } from "../embeddings/staleness.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { describeError } from "../redis/redis.service.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";

export const EMBEDDINGS_QUEUE = QUEUES.embeddings;
export const EMBED_BOOK_JOB = "embed-book";

/** Job payload. The worker rebuilds the document from the row; the hash is what was seen. */
export interface EmbedBookJob {
  productId: string;
  contentHash: string;
}

/**
 * Deterministic id: the same book with the same text is queued once, however many saves
 * happen before the worker gets to it. BullMQ forbids ":" in custom ids.
 */
export const embedJobId = (productId: string, hash: string) =>
  `embed-${productId}-${hash.slice(0, 16)}`;

/**
 * Producer side of the `embeddings` queue (CHECKLIST 11): after a book write, queue a
 * re-embed only when the embedded text changed (title, subtitle, authors, subjects,
 * description), by comparing its SHA-256 with ProductEmbedding.contentHash, or when
 * the vector came from another model. The worker embeds (EmbeddingJobs, CHECKLIST 15).
 *
 * The queue's Redis connection opens on the first job, like RedisService, so the API
 * still boots while Redis is down.
 */
@Injectable()
export class EmbeddingsQueue implements OnModuleDestroy {
  private readonly log = new Logger("EmbeddingsQueue");
  private queue: Queue<EmbedBookJob> | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly embeddings: EmbeddingService,
  ) {}

  private get bull(): Queue<EmbedBookJob> {
    this.queue ??= new Queue<EmbedBookJob>(EMBEDDINGS_QUEUE, {
      connection: producerConnection(this.config.env.REDIS_URL),
      defaultJobOptions: QUEUE_DEFAULTS.embeddings,
    });
    return this.queue;
  }

  /**
   * Queues the books whose text changed. Never throws: the write is committed, and a book
   * missed here is picked up by the bulk re-embed command (`pnpm embeddings:reembed`).
   * Returns the ids queued.
   */
  async enqueueIfChanged(productIds: Iterable<string>): Promise<string[]> {
    const ids = [...new Set(productIds)];
    if (ids.length === 0) return [];
    try {
      return await this.queueStale(ids);
    } catch (error) {
      this.log.warn(
        `Embedding jobs not queued for ${ids.join(", ")}: ${describeError(error as Error)}`,
      );
      return [];
    }
  }

  /**
   * ★ The bulk re-embed (CHECKLIST 15): every book, in pages, through the same staleness
   * check as a single edit, so only missing or out-of-date vectors are queued (all of
   * them after a model change). Throws on failure: it's a command someone is watching.
   */
  async enqueueAll(pageSize = 500): Promise<{ books: number; queued: number }> {
    let books = 0;
    let queued = 0;
    let after: string | undefined;
    for (;;) {
      const page = await this.prisma.product.findMany({
        where: after ? { id: { gt: after } } : {},
        select: { id: true },
        orderBy: { id: "asc" },
        take: pageSize,
      });
      if (page.length === 0) break;
      books += page.length;
      queued += (await this.queueStale(page.map((p) => p.id))).length;
      after = page.at(-1)!.id;
    }
    return { books, queued };
  }

  /** The stale ones among these books, queued (one job per book and text). Throws. */
  private async queueStale(ids: string[]): Promise<string[]> {
    const books = await this.prisma.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        title: true,
        subtitle: true,
        authorNames: true,
        tags: true,
        description: true,
        embedding: { select: { contentHash: true, model: true } },
      },
    });
    const stored = new Map(
      books.flatMap((book) => (book.embedding ? [[book.id, book.embedding] as const] : [])),
    );
    const stale = booksToEmbed(books, stored, this.embeddings.model).map((todo) => ({
      productId: todo.id,
      contentHash: todo.hash,
    }));
    if (stale.length === 0) return [];
    await addWhenReachable(this.bull, () =>
      this.bull.addBulk(
        stale.map((data) => ({
          name: EMBED_BOOK_JOB,
          data,
          opts: { jobId: embedJobId(data.productId, data.contentHash) },
        })),
      ),
    );
    return stale.map((s) => s.productId);
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
