import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { Prisma } from "../../generated/prisma/client.js";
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
  /** X's first-credited author: "like X" also ranks that author's other books. */
  authorId: string | null;
}

export interface QueryVector {
  /** Null for a query that is only filters ("Krimi unter 12 Euro"): rank without vectors. */
  vector: number[] | null;
  likeBook: LikeBook | null;
  /**
   * X's work, and every work with an edition titled exactly like X: the search SQL leaves
   * them out ("like The Hobbit" should never answer "The Hobbit, hardcover"). The second
   * part catches the same book filed under two works, as Open Library sometimes does:
   * the English "Lord of the Rings" work also holds a German "Der Herr der Ringe".
   */
  excludeWorkIds: string[];
}

/**
 * Turns a parsed query into the vector the search ranks by (CHECKLIST 12.2 "like X").
 * With "like X", X is found by trigram title match ("Hobit" still works) and its
 * **stored** embedding is the query, blended with the rest of the text. Without it, or
 * when no title matches, the text itself is embedded (the title words included, so
 * "like Agatha Christie" still means something).
 */
/** "like X": how close a title must be (pg_trgm strict word similarity, 0–1), measured. */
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
   * ★ The book a "like X" means (CHECKLIST 18), among active books that have a vector from
   * the current model. X is compared with the edition's title and its work's original
   * title, so "like Dune" finds the German *Der Wüstenplanet* (work "Dune") and "like
   * Pride and Prejudice" *Stolz und Vorurteil*.
   *
   * - An exact title (ignoring case and a trailing full stop: *Es.*) wins, the
   *   edition's own before the work's ("like The Hobbit" is the
   *   English *The Hobbit*, not *Der Kleine Hobbit*, whose work is also "The Hobbit").
   * - Otherwise strict word similarity ≥ LIKE_MIN_SIMILARITY: whole words, so a typo
   *   still matches ("hary poter" 0.60, "The Hobit" 0.75) but "Dune" no longer matches
   *   inside "Dunkel" (0.33, it used to pick *Zwischen Nacht und Dunkel*).
   * - X shorter than LIKE_MIN_PARTIAL_LENGTH matches exact titles only: "We" is a whole
   *   word of *All the Light We Cannot See* (1.0), but "like We" doesn't mean that book.
   *   "like It" still finds *It*.
   * Ties go to the better-known edition.
   */
  async findLikeBook(text: string): Promise<{ book: LikeBook; embedding: number[] } | null> {
    const needle = text.trim();
    if (!needle) return null;
    const partial = needle.length >= LIKE_MIN_PARTIAL_LENGTH;
    // Titles compared without case or trailing punctuation: the German *Es.* is "Es".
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

  /** X's work plus every work with an edition of the same title, ignoring case. */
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
