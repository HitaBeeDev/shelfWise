import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Queue } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { EmbeddingService } from "../embeddings/embedding.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { describeError } from "../redis/redis.service.js";
import { enqueueCatalogEmbeddings } from "./enqueue-catalog-embeddings.js";
import { addWhenReachable, producerConnection, QUEUE_DEFAULTS, QUEUES } from "./queues.js";
import { staleEmbeddingJobs } from "./stale-embedding-jobs.js";

export const EMBEDDINGS_QUEUE = QUEUES.embeddings;
export const EMBED_BOOK_JOB = "embed-book";

/** The worker rebuilds the document from the row; `hash` is what was seen when queued. */
export interface EmbedBookJob {
  productId: string;
  contentHash: string;
}

/**
 * The same book with the same text is queued once however often it's saved. BullMQ forbids
 * ":" in ids.
 */
export const embedJobId = (productId: string, hash: string) =>
  `embed-${productId}-${hash.slice(0, 16)}`;

/**
 * Queues a re-embed only when the embedded text or the model changed. The connection opens
 * on the first job, so the API still boots while Redis is down.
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
   * Never throws: the write is committed, and `pnpm embeddings:reembed` picks up anything
   * missed.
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
   * The bulk re-embed: every book, in pages, through the same staleness
   * check as a single edit, so only missing or out-of-date vectors are queued (all of
   * them after a model change). Throws on failure: it's a command someone is watching.
   */
  async enqueueAll(pageSize = 500): Promise<{ books: number; queued: number }> {
    return enqueueCatalogEmbeddings(this.prisma.product, pageSize, (ids) => this.queueStale(ids));
  }

  /** The stale ones among these books, queued (one job per book and text). Throws. */
  private async queueStale(ids: string[]): Promise<string[]> {
    const stale = await staleEmbeddingJobs(this.prisma.product, ids, this.embeddings.model);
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
