import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type HardFilterContext, hardFilterSql } from "./hard-filters.js";
import type { HardConstraints } from "./parse-query.js";

/** Candidates the vector half hands to rank fusion. */
export const VECTOR_LIMIT = 50;

export interface VectorHit {
  id: string;
  /** Cosine distance, 0 = same direction; vectors are unit length, so 0…2. */
  distance: number;
}

/**
 * The vector half of hybrid search (CHECKLIST 12.3): the books nearest the query vector
 * among those that pass every hard constraint.
 *
 * An **exact scan**: there is no vector index, so Postgres computes the distance for
 * every row that passes the WHERE, then sorts. The filters run first, which is what keeps
 * strict queries full. An approximate index (HNSW) would fetch ~40 nearest rows and filter
 * afterwards, so "under €15, German, under 200 pages" could come back nearly empty
 * (CHECKLIST 7.2). At this catalog size the scan takes milliseconds.
 */
@Injectable()
export class VectorSearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  async search(
    vector: readonly number[],
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = VECTOR_LIMIT,
  ): Promise<VectorHit[]> {
    const rows = await this.prisma.$queryRaw<{ id: string; distance: number }[]>(
      this.sql(vector, hard, ctx, limit),
    );
    return rows.map((row) => ({ id: row.id, distance: Number(row.distance) }));
  }

  /**
   * `EXPLAIN (ANALYZE, BUFFERS)` of exactly the query `search()` runs, for
   * `pnpm search:latency` and docs/SEARCH.md: proof that it is a sequential (exact) scan.
   */
  async explain(
    vector: readonly number[],
    hard: HardConstraints,
    ctx: HardFilterContext = {},
    limit = VECTOR_LIMIT,
  ): Promise<string> {
    const rows = await this.prisma.$queryRaw<{ "QUERY PLAN": string }[]>(
      Prisma.sql`EXPLAIN (ANALYZE, BUFFERS) ${this.sql(vector, hard, ctx, limit)}`,
    );
    return rows.map((row) => row["QUERY PLAN"]).join("\n");
  }

  private sql(
    vector: readonly number[],
    hard: HardConstraints,
    ctx: HardFilterContext,
    limit: number,
  ): Prisma.Sql {
    if (vector.length !== this.embeddings.dimensions) {
      throw new Error(
        `Query vector has ${vector.length} dimensions, not ${this.embeddings.dimensions}`,
      );
    }
    const query = `[${vector.join(",")}]`;
    // Only vectors from the current model: mid re-embed, old rows aren't comparable.
    return Prisma.sql`
      SELECT p.id::text, (e.embedding <=> ${query}::vector)::float8 AS distance
      FROM products p
      JOIN product_embeddings e ON e.product_id = p.id AND e.model = ${this.embeddings.model}
      WHERE ${hardFilterSql(hard, ctx)}
      ORDER BY distance, p.id
      LIMIT ${limit}`;
  }
}
