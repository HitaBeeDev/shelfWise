import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../../embeddings/embedding.service.js";
import { Prisma } from "../../../generated/prisma/client.js";
import { PrismaService } from "../../../prisma/prisma.service.js";
import type { Anchor, SimilarityRow } from "./ranking/similarity-ranking.js";

/** Every sellable edition's similarity to each anchor book. */
@Injectable()
export class EmbeddingSimilarity {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  /** An exact scan (D7): a few thousand dot products. */
  async to(anchors: readonly Anchor[], exclude: ReadonlySet<string>): Promise<SimilarityRow[]> {
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        workId: string;
        language: string;
        stock: number;
        ratingAvg: number;
        ratingCount: number;
        genreId: string;
        genreParentId: string | null;
        anchorId: string;
        similarity: number;
      }[]
    >(Prisma.sql`
      SELECT p.id::text, p.work_id::text AS "workId", p.language, p.stock,
        p.rating_avg::float8 AS "ratingAvg", p.rating_count AS "ratingCount",
        p.genre_id::text AS "genreId", g.parent_id::text AS "genreParentId",
        a.id::text AS "anchorId", (1 - (e.embedding <=> ae.embedding))::float8 AS similarity
      FROM unnest(${anchors.map((a) => a.id)}::uuid[]) AS a(id)
      JOIN product_embeddings ae ON ae.product_id = a.id AND ae.model = ${this.embeddings.model}
      JOIN product_embeddings e ON e.model = ${this.embeddings.model}
      JOIN products p ON p.id = e.product_id
      JOIN genres g ON g.id = p.genre_id
      WHERE p.is_active AND p.stock > 0
        AND NOT (p.work_id = ANY(${[...exclude]}::uuid[]))`);
    return rows.map((r) => ({ ...r, similarity: Number(r.similarity) }));
  }
}
