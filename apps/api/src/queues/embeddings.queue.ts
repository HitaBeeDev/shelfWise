import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { buildBookDocument, contentHash } from "../embeddings/book-document.js";
import { EmbeddingService } from "../embeddings/embedding.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { describeError } from "../redis/redis.service.js";

export const EMBEDDINGS_QUEUE = "embeddings";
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
 * the vector came from another model. The worker (Phase 15) does the embedding.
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
      connection: { url: this.config.env.REDIS_URL },
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: "exponential", delay: 10_000 },
        removeOnComplete: 1_000,
        removeOnFail: false, // kept for inspection
      },
    });
    return this.queue;
  }

  /**
   * Queues the books whose text changed. Never throws: the write is committed, and a book
   * missed here is picked up by the bulk re-embed command (Phase 15). Returns the ids queued.
   */
  async enqueueIfChanged(productIds: Iterable<string>): Promise<string[]> {
    const ids = [...new Set(productIds)];
    if (ids.length === 0) return [];
    try {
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
      const stale = books.flatMap((book) => {
        const hash = contentHash(buildBookDocument(book));
        const current =
          book.embedding?.contentHash === hash && book.embedding.model === this.embeddings.model;
        return current ? [] : [{ productId: book.id, contentHash: hash }];
      });
      if (stale.length === 0) return [];
      await this.bull.addBulk(
        stale.map((data) => ({
          name: EMBED_BOOK_JOB,
          data,
          opts: { jobId: embedJobId(data.productId, data.contentHash) },
        })),
      );
      return stale.map((s) => s.productId);
    } catch (error) {
      this.log.warn(
        `Embedding jobs not queued for ${ids.join(", ")}: ${describeError(error as Error)}`,
      );
      return [];
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue?.close();
  }
}
