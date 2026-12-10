import type { INestApplicationContext } from "@nestjs/common";

import { fromDist } from "../support/eval-app.ts";

const { AuthorResolver } = await fromDist<
  typeof import("../../src/modules/search/author-resolver.service.ts")
>("modules/search/author-resolver.service.js");
const { KeywordSearchService } = await fromDist<
  typeof import("../../src/modules/search/keyword-search.service.ts")
>("modules/search/keyword-search.service.js");
const { QueryVectorService } = await fromDist<
  typeof import("../../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { VectorSearchService } = await fromDist<
  typeof import("../../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { parseQuery } = await fromDist<typeof import("../../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);

/** The two questions the floor measurement asks of a query. */
export function floorProbes(app: INestApplicationContext) {
  const authors = app.get(AuthorResolver);
  const keywords = app.get(KeywordSearchService);
  const queryVectors = app.get(QueryVectorService);
  const vectors = app.get(VectorSearchService);

  /** The vector half for one query, as search runs it (its hard filters, the "like" book). */
  async function vectorHits(q: string) {
    const parse = parseQuery(q);
    const { vector, excludeWorkIds } = await queryVectors.build(parse);
    if (!vector) return null;
    return vectors.search(vector, parse.hard, { excludeWorkIds });
  }

  /**
   * The other candidate rule: keep results only when the query has some evidence besides
   * the vector, i.e. a keyword / title / author match, a parsed filter or preference, a
   * resolved author, or a resolved "like" book.
   */
  async function evidence(q: string): Promise<string[]> {
    const parse = parseQuery(q);
    const why: string[] = [];
    if (Object.keys(parse.hard).length) why.push("filter");
    if (parse.soft.preferShort || parse.soft.preferHardcover) why.push("preference");
    const author = parse.authorText ? await authors.resolve(parse.authorText) : null;
    if (author) why.push("author");
    const { likeBook, excludeWorkIds } = await queryVectors.build(parse);
    if (likeBook) why.push("like");
    const text = [
      parse.semanticText,
      parse.likeText && !excludeWorkIds.length ? parse.likeText : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (text) {
      const hits = await keywords.search(text, parse.hard, {
        authorId: author?.id ?? null,
        excludeWorkIds,
      });
      if (hits.fullText.length) why.push("fullText");
      if (hits.title.length) why.push("title");
      if (hits.author.length) why.push("authorTypo");
    }
    return why;
  }

  return { vectorHits, evidence };
}

export type FloorProbes = ReturnType<typeof floorProbes>;
