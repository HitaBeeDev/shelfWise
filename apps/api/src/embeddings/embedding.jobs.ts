import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { EMBED_BOOK_JOB, type EmbedBookJob } from "../queues/embeddings.queue.js";
import { QUEUES, workerOptions } from "../queues/queues.js";
import { buildBookDocument, contentHash } from "./book-document.js";
import { EmbeddingService } from "./embedding.service.js";
import { upsertEmbedding } from "./store.js";

export type EmbedOutcome = "embedded" | "unchanged" | "deleted";

/**
 * Embeds the book's text as it is now, not as queued: with two quick edits, whichever job
 * runs writes the current text with its hash, so the stored hash always describes the
 * stored vector. One job at a time, because embedding is CPU-bound and shares the worker's
 * memory. Search keeps the old vector while a failed job retries.
 */
@Injectable()
export class EmbeddingJobs implements OnModuleDestroy {
  private readonly log = new Logger("EmbeddingJobs");
  private worker: Worker<EmbedBookJob> | undefined;

  constructor(
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  async embed(productId: string): Promise<EmbedOutcome> {
    const book = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        title: true,
        subtitle: true,
        authorNames: true,
        tags: true,
        description: true,
        embedding: { select: { contentHash: true, model: true } },
      },
    });
    if (!book) return "deleted";
    const document = buildBookDocument(book);
    const hash = contentHash(document);
    if (book.embedding?.contentHash === hash && book.embedding.model === this.embeddings.model) {
      return "unchanged";
    }
    const [vector] = await this.embeddings.embed([document]);
    await upsertEmbedding(this.prisma, {
      productId,
      vector: vector!,
      model: this.embeddings.model,
      contentHash: hash,
    });
    return "embedded";
  }

  run(job: Pick<Job<EmbedBookJob>, "name" | "data">): Promise<EmbedOutcome> {
    if (job.name !== EMBED_BOOK_JOB || !job.data.productId) {
      throw new UnrecoverableError(`Unknown embeddings job: ${job.name}`);
    }
    return this.embed(job.data.productId);
  }

  /** Worker process only. */
  start(): void {
    this.worker = new Worker<EmbedBookJob>(QUEUES.embeddings, (job) => this.run(job), {
      ...workerOptions(this.config.env.REDIS_URL),
      concurrency: 1,
    });
    this.worker.on("completed", (job, outcome: EmbedOutcome) => {
      if (outcome === "embedded") this.log.log(`Embedded book ${job.data.productId}`);
    });
    this.worker.on("failed", (job, error) => {
      this.log.error(
        `embed-book ${job?.data.productId ?? ""} failed (attempt ${job?.attemptsMade ?? "?"}): ${error.message}`,
      );
    });
    this.log.log(`Processing ${QUEUES.embeddings} with ${this.embeddings.model}`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
  }
}
