import { Injectable, Logger } from "@nestjs/common";

import { buildBookDocument } from "../../embeddings/book-document.js";
import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { ProviderBook } from "./book-provider.js";
import { type BroadShelf, broadShelfOf } from "./broad-shelf.js";

const CENTROID_TTL_MS = 3_600_000;

/** Shelves a book with no subjects by its embedding; see broad-shelf.ts. */
@Injectable()
export class BroadShelfClassifier {
  private readonly log = new Logger("BroadShelf");
  private centroids: { value: Record<BroadShelf, number[]> | null; at: number } | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  /** Same order; null without a clear lead. Never throws. */
  async classify(books: readonly ProviderBook[]): Promise<(BroadShelf | null)[]> {
    if (books.length === 0) return [];
    try {
      const centroids = await this.load();
      if (!centroids) return books.map(() => null);
      const vectors = await this.embeddings.embed(
        books.map((book) =>
          buildBookDocument({
            title: book.title,
            subtitle: book.subtitle,
            authorNames: book.authors.map((a) => a.name).join(", "),
            tags: book.tags,
            description: book.description ?? "",
          }),
        ),
      );
      return vectors.map((vector) => broadShelfOf(vector, centroids));
    } catch (error) {
      this.log.warn(`Couldn't shelve by similarity: ${String(error)}`);
      return books.map(() => null);
    }
  }

  /** Cached for an hour. */
  private async load(): Promise<Record<BroadShelf, number[]> | null> {
    if (this.centroids && Date.now() - this.centroids.at < CENTROID_TTL_MS) {
      return this.centroids.value;
    }
    const rows = await this.prisma.$queryRaw<{ parent: string; centroid: string }[]>`
      SELECT coalesce(par.slug, g.slug) AS parent, avg(e.embedding)::text AS centroid
      FROM product_embeddings e
      JOIN products p ON p.id = e.product_id
      JOIN genres g ON g.id = p.genre_id
      LEFT JOIN genres par ON par.id = g.parent_id
      WHERE p.is_active AND e.model = ${this.embeddings.model}
      GROUP BY 1
    `;
    const parse = (text: string | undefined) => (text ? (JSON.parse(text) as number[]) : undefined);
    const fiction = parse(rows.find((r) => r.parent === "fiction")?.centroid);
    const nonFiction = parse(rows.find((r) => r.parent === "non-fiction")?.centroid);
    const value = fiction && nonFiction ? { fiction, "non-fiction": nonFiction } : null;
    this.centroids = { value, at: Date.now() };
    return value;
  }
}
