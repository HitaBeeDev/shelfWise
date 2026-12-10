import { Injectable } from "@nestjs/common";

import { EmbeddingService } from "../../embeddings/embedding.service.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { type LikeBook, LikeBookFinder } from "./like-book.service.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { blendQueryVector } from "./query-vector.js";

export interface QueryVector {
  /** Null for filters-only queries. */
  vector: number[] | null;
  likeBook: LikeBook | null;
  /** Never returned: X's own work and any filed under the same title. */
  excludeWorkIds: string[];
}

/** The vector the semantic half searches with: X's own vector blended with the other words. */
@Injectable()
export class QueryVectorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly likeBooks: LikeBookFinder,
    private readonly embeddings: EmbeddingService,
  ) {}

  async build(parse: Pick<QueryParse, "likeText" | "semanticText">): Promise<QueryVector> {
    const like = parse.likeText ? await this.likeBooks.find(parse.likeText) : null;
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
   * "like The Hobbit" should never answer "The Hobbit, hardcover": X's work, plus works
   * with an edition titled exactly like X, because Open Library sometimes files one book
   * under two.
   */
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
