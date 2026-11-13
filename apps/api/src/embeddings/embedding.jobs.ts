import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { type Job, UnrecoverableError, Worker } from "bullmq";

import { AppConfig } from "../config/config.module.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { EMBED_BOOK_JOB, type EmbedBookJob } from "../queues/embeddings.queue.js";
import { QUEUES, workerConnection } from "../queues/queues.js";
import { buildBookDocument, contentHash } from "./book-document.js";
import { EmbeddingService } from "./embedding.service.js";
import { upsertEmbedding } from "./store.js";

export type EmbedOutcome = "embedded" | "unchanged" | "deleted";

/**
 * ★ The `embed-book` processor (CHECKLIST 15), worker process only: the model loads in
 * the worker (EmbeddingService preloads on boot), never on a request.
 *
 * It embeds the book's text **as it is now**, not as it was when queued: two quick edits
 * queue two jobs, and whichever runs writes the current text with its hash, so the
 * stored hash always describes the stored vector. Skipped when that hash and the model
 * already match (the other job got there first), or when the book was deleted.
 *
 * One job at a time: embedding is CPU-bound and the model shares the worker's memory.
 * A failure (model files missing, database down) is retried with backoff
 * (`QUEUE_DEFAULTS.embeddings`); search keeps the old vector meanwhile.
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

  /** Runs one job by name (the worker calls it; tests too). */
  run(job: Pick<Job<EmbedBookJob>, "name" | "data">): Promise<EmbedOutcome> {
    if (job.name !== EMBED_BOOK_JOB || !job.data.productId) {
      throw new UnrecoverableError(`Unknown embeddings job: ${job.name}`);
    }
    return this.embed(job.data.productId);
  }

  /** Starts processing the `embeddings` queue (worker process only). */
  start(): void {
    this.worker = new Worker<EmbedBookJob>(QUEUES.embeddings, (job) => this.run(job), {
      connection: workerConnection(this.config.env.REDIS_URL),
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
