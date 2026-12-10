import { Injectable, NotFoundException } from "@nestjs/common";
import type { SimilarBooksResponse } from "@shelfwise/shared";

import { EmbeddingService } from "../../../embeddings/embedding.service.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import { MIN_SIMILARITY } from "../personal-shelves/ranking/similarity-ranking.js";
import { summariesInOrder } from "../product-summary.js";

export const SIMILAR_LIMIT = 8;

@Injectable()
export class SimilarBooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  /**
   * Nearest by embedding with the same floor as the personal shelves. When that gives too
   * few (a new or unusual book), the rest is filled by genre (3) and shared tags (1 each).
   */
  async similar(slug: string): Promise<SimilarBooksResponse> {
    const book = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true, workId: true, genreId: true, tags: true, language: true },
    });
    if (!book) throw new NotFoundException("No book with that slug.");

    const byVector = await this.prisma.$queryRaw<{ id: string; workId: string }[]>`
      SELECT id, work_id::text AS "workId" FROM (
        SELECT DISTINCT ON (p.work_id) p.id::text AS id, p.work_id,
          e.embedding <=> b.embedding AS distance
        FROM product_embeddings b
        JOIN product_embeddings e ON e.model = b.model
        JOIN products p ON p.id = e.product_id
        WHERE b.product_id = ${book.id}::uuid AND b.model = ${this.embeddings.model}
          AND p.is_active AND p.stock > 0 AND p.work_id <> ${book.workId}::uuid
          AND 1 - (e.embedding <=> b.embedding) >= ${MIN_SIMILARITY}
        ORDER BY p.work_id, (p.language = ${book.language}) DESC, distance, p.id
      ) nearest
      ORDER BY distance, id
      LIMIT ${SIMILAR_LIMIT}`;

    const exclude = [book.workId, ...byVector.map((r) => r.workId)];
    const byTags =
      byVector.length >= SIMILAR_LIMIT
        ? []
        : await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM (
        SELECT DISTINCT ON (work_id) id, score, rating_avg
        FROM (
          SELECT p.id, p.work_id, p.rating_avg,
            (CASE WHEN p.genre_id = ${book.genreId}::uuid THEN 3 ELSE 0 END)
              + cardinality(ARRAY(
                  SELECT unnest(p.tags) INTERSECT SELECT unnest(${book.tags}::text[])
                )) AS score
          FROM products p
          WHERE p.is_active AND p.stock > 0
            AND NOT (p.work_id = ANY(${exclude}::uuid[]))
            AND (p.genre_id = ${book.genreId}::uuid OR p.tags && ${book.tags}::text[])
        ) candidates
        ORDER BY work_id, score DESC, rating_avg DESC, id
      ) best_per_work
      ORDER BY score DESC, rating_avg DESC, id
      LIMIT ${SIMILAR_LIMIT - byVector.length}`;
    const ranked = [...byVector, ...byTags];
    if (ranked.length === 0) return { items: [] };
    return {
      items: await summariesInOrder(
        this.prisma,
        ranked.map((r) => r.id),
      ),
    };
  }
}
