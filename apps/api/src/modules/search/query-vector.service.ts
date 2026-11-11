import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { QueryParse } from "./parse-query.js";
import { blendQueryVector, parseVector } from "./query-vector.js";

/** The book a "like X" query resolved to (the "Like: The Hobbit" chip). */
export interface LikeBook {
  id: string;
  slug: string;
  title: string;
  authorNames: string;
  workId: string;
}

export interface QueryVector {
  /** Null for a query that is only filters ("Krimi unter 12 Euro"): rank without vectors. */
  vector: number[] | null;
  likeBook: LikeBook | null;
  /**
   * X's work: the search SQL leaves out X and its other editions ("like The Hobbit"
   * should never answer "The Hobbit, hardcover").
   */
  excludeWorkId: string | null;
}

/**
 * Turns a parsed query into the vector the search ranks by (CHECKLIST 12.2 "like X").
 * With "like X", X is found by trigram title match ("Hobit" still works) and its
 * **stored** embedding is the query, blended with the rest of the text. Without it, or
 * when no title matches, the text itself is embedded (the title words included, so
 * "like Agatha Christie" still means something).
 */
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
        excludeWorkId: like.book.workId,
      };
    }
    const text = [parse.likeText, parse.semanticText].filter(Boolean).join(" ");
    return { vector: text ? await this.embedOne(text) : null, likeBook: null, excludeWorkId: null };
  }

  /**
   * Best title match among active books that have a vector from the current model.
   * `<%` is pg_trgm's word-similarity operator (threshold 0.6), served by
   * products_title_trgm_idx; ties go to the better-known edition.
   */
  async findLikeBook(text: string): Promise<{ book: LikeBook; embedding: number[] } | null> {
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        slug: string;
        title: string;
        author_names: string;
        work_id: string;
        embedding: string;
      }[]
    >`
      SELECT p.id::text, p.slug, p.title, p.author_names, p.work_id::text, e.embedding::text
      FROM products p
      JOIN product_embeddings e ON e.product_id = p.id AND e.model = ${this.embeddings.model}
      WHERE p.is_active AND ${text} <% p.title
      ORDER BY word_similarity(${text}, p.title) DESC, p.rating_count DESC, p.id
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
      },
      embedding: parseVector(row.embedding),
    };
  }

  private async embedOne(text: string): Promise<number[]> {
    const [vector] = await this.embeddings.embed([text]);
    return vector!;
  }
}
