import { Injectable, Logger } from "@nestjs/common";

import { AppConfig } from "../../config/config.module.js";
import { EmbeddingJobs } from "../../embeddings/embedding.jobs.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EmbeddingsQueue } from "../../queues/embeddings.queue.js";
import type { ProviderBook } from "./book-provider.js";
import { AuthorGenreShelving } from "./live-catalog/author-genre-shelving.service.js";
import { LiveBookStore } from "./live-catalog/live-book-store.service.js";

/** A page of 24 in a few round trips without hogging the pool. */
const SAVE_CONCURRENCY = 4;

/**
 * Books found on Open Library become shop books the moment a shopper sees them, so carts,
 * wishlists, orders and reviews can reference them (D11). Only books shoppers actually saw
 * are saved, never extra pages. Saved books are never overwritten from Open Library: staff
 * may have edited them, and prices mustn't change under a cart.
 */
@Injectable()
export class LiveCatalogService {
  private readonly log = new Logger("LiveCatalog");
  readonly enabled: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly store: LiveBookStore,
    private readonly shelving: AuthorGenreShelving,
    private readonly embeddings: EmbeddingsQueue,
    private readonly embedNow: EmbeddingJobs,
    config: AppConfig,
  ) {
    this.enabled = config.env.OPEN_LIBRARY_LIVE ?? config.env.NODE_ENV !== "test";
  }

  /** Shop ids in the same order; null for a book with no shop genre. */
  async save(
    books: readonly ProviderBook[],
    options: { embedNow?: boolean } = {},
  ): Promise<(string | null)[]> {
    if (books.length === 0) return [];
    const existing = await this.prisma.product.findMany({
      where: { isbn: { in: books.map((b) => b.isbn) } },
      select: { id: true, isbn: true },
    });
    const ids = new Map(existing.map((p) => [p.isbn, p.id]));
    const created: string[] = [];
    const toCreate = await this.shelving.shelve(books.filter((b) => !ids.has(b.isbn)));
    for (let i = 0; i < toCreate.length; i += SAVE_CONCURRENCY) {
      const results = await Promise.all(
        toCreate.slice(i, i + SAVE_CONCURRENCY).map((book) => this.store.saveOne(book)),
      );
      results.forEach((result) => {
        if (!result) return;
        ids.set(result.isbn, result.id);
        if (result.created) created.push(result.id);
      });
    }
    if (created.length > 0) {
      this.log.log(`Saved ${created.length} book(s) from Open Library`);
      // Search candidates are ranked in this same request, so they're embedded now. Browsed
      // books go to the worker.
      const queued = options.embedNow ? await this.embedNowOrQueue(created) : created;
      if (queued.length > 0) await this.embeddings.enqueueIfChanged(queued);
    }
    return books.map((b) => ids.get(b.isbn) ?? null);
  }
  /** Returns the ones that failed, for the queue to retry. */
  private async embedNowOrQueue(ids: string[]): Promise<string[]> {
    const failed: string[] = [];
    for (const id of ids) {
      try {
        await this.embedNow.embed(id);
      } catch (error) {
        this.log.warn(`Embedding ${id} now failed, queued instead: ${String(error)}`);
        failed.push(id);
      }
    }
    return failed;
  }
}
