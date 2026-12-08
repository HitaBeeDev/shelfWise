import { Injectable, Logger } from "@nestjs/common";

import { buildBookDocument } from "../../embeddings/book-document.js";
import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { ProviderBook } from "./book-provider.js";

/*
 * Fiction or non-fiction for books with no subjects at all, common in German records.
 * Compares the book's embedding with the average of the shop's fiction and non-fiction
 * books; only a clear lead decides, and never a specific genre, which would be a guess.
 *
 * Measured on 482 embedded books: 91.5% right when forced, 96.9% with a lead of at least
 * 0.04. SHELVE_MARGIN is stricter than that.
 */

export const SHELVE_MARGIN = 0.05;
const CENTROID_TTL_MS = 3_600_000;

export type BroadShelf = "fiction" | "non-fiction";

function cosine(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

export function broadShelfOf(
  vector: readonly number[],
  centroids: Readonly<Record<BroadShelf, readonly number[]>>,
  margin = SHELVE_MARGIN,
): BroadShelf | null {
  const fiction = cosine(vector, centroids.fiction);
  const nonFiction = cosine(vector, centroids["non-fiction"]);
  if (Math.abs(fiction - nonFiction) < margin) return null;
  return fiction > nonFiction ? "fiction" : "non-fiction";
}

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
