import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { QueryParse } from "./parse-query.js";
import { blendQueryVector, parseVector } from "./query-vector.js";

export interface LikeBook {
  id: string;
  slug: string;
  title: string;
  authorNames: string;
  workId: string;
  /** "like X" also ranks this author's other books. */
  authorId: string | null;
}

export interface QueryVector {
  /** Null for filters-only queries. */
  vector: number[] | null;
  likeBook: LikeBook | null;
  /**
   * "like The Hobbit" should never answer "The Hobbit, hardcover". Includes works with an
   * edition titled exactly like X, because Open Library sometimes files one book under two.
   */
  excludeWorkIds: string[];
}

/** pg_trgm strict word similarity, measured. */
export const LIKE_MIN_SIMILARITY = 0.6;
/** Shorter X ("It", "We") only matches a title exactly. */
export const LIKE_MIN_PARTIAL_LENGTH = 4;

@Injectable()
export class QueryVectorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingService,
  ) {}

  async build(parse: Pick<QueryParse, "likeText" | "semanticText">): Promise<QueryVector> {
    const like = parse.likeText ? await this.findLikeBook(parse.likeText) : null;
    if (like) {
      const rest = parse.semanticText ? await this.embedOne(parse.semanticText) : null;
      return {
        vector: blendQueryVector(like.embedding, rest),
        likeBook: like.book,
        excludeWorkIds: await this.sameTitleWorks(like.book),
      };
    }
    const text = [parse.likeText, parse.semanticText].filter(Boolean).join(" ");
    return { vector: text ? await this.embedOne(text) : null, likeBook: null, excludeWorkIds: [] };
  }

  /**
   * Compares X with the edition's title and its work's original title, so "like Dune" finds
   * *Der Wüstenplanet*. An exact title wins, the edition's own before the work's. Otherwise
   * strict word similarity: a typo still matches ("The Hobit" 0.75), but "Dune" no longer
   * matches inside "Dunkel". Short X matches exact titles only: "We" is a whole word of
   * *All the Light We Cannot See*, but "like We" doesn't mean that book.
   */
  async findLikeBook(text: string): Promise<{ book: LikeBook; embedding: number[] } | null> {
    const needle = text.trim();
    if (!needle) return null;
    const partial = needle.length >= LIKE_MIN_PARTIAL_LENGTH;
    // The German *Es.* is "Es".
    const bareNeedle = needle.toLowerCase().replace(/[\s.!?,;:]+$/u, "");
    const bare = (column: Prisma.Sql) =>
      Prisma.sql`lower(regexp_replace(${column}, '[[:space:].!?,;:]+$', ''))`;
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        slug: string;
        title: string;
        author_names: string;
        work_id: string;
        embedding: string;
        author_id: string | null;
      }[]
    >`
      WITH candidates AS (
        SELECT p.id, p.slug, p.title, p.author_names, p.work_id, p.rating_count,
               e.embedding,
               ${bare(Prisma.sql`p.title`)} = ${bareNeedle} AS exact_edition,
               (${bare(Prisma.sql`p.title`)} = ${bareNeedle} OR ${bare(Prisma.sql`w.title`)} = ${bareNeedle}) AS exact,
               GREATEST(strict_word_similarity(${needle}, p.title),
                        strict_word_similarity(${needle}, w.title)) AS score
        FROM products p
        JOIN works w ON w.id = p.work_id
        JOIN product_embeddings e ON e.product_id = p.id AND e.model = ${this.embeddings.model}
        WHERE p.is_active
      )
      SELECT c.id::text, c.slug, c.title, c.author_names, c.work_id::text, c.embedding::text,
             (SELECT pa.author_id::text FROM product_authors pa
              WHERE pa.product_id = c.id ORDER BY pa.position LIMIT 1) AS author_id
      FROM candidates c
      WHERE c.exact OR (${partial} AND c.score >= ${LIKE_MIN_SIMILARITY})
      ORDER BY c.exact_edition DESC, c.exact DESC, c.score DESC, c.rating_count DESC, c.id
      LIMIT 1`;
    const row = rows[0];
    if (!row) return null;
    return {
      book: {
        id: row.id,
        slug: row.slug,
        title: row.title,
        authorNames: row.author_names,
        workId: row.work_id,
        authorId: row.author_id,
      },
      embedding: parseVector(row.embedding),
    };
  }

  private async sameTitleWorks(book: LikeBook): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ work_id: string }[]>`
      SELECT DISTINCT p.work_id::text FROM products p
      WHERE lower(p.title) = lower(${book.title}) AND p.work_id <> ${book.workId}::uuid`;
    return [book.workId, ...rows.map((row) => row.work_id).sort()];
  }

  private async embedOne(text: string): Promise<number[]> {
    const [vector] = await this.embeddings.embed([text]);
    return vector!;
  }
}
