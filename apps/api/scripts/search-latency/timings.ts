import { performance } from "node:perf_hooks";

import type { INestApplicationContext } from "@nestjs/common";

import type { SearchRanker } from "../../src/modules/search/search-ranker.service.ts";
import { fromDist } from "../support/eval-app.ts";

const { AuthorResolver } = await fromDist<
  typeof import("../../src/modules/search/author-resolver.service.ts")
>("modules/search/author-resolver.service.js");
const { VectorSearchService } = await fromDist<
  typeof import("../../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { QueryVectorService } = await fromDist<
  typeof import("../../src/modules/search/query-vector.service.ts")
>("modules/search/query-vector.service.js");
const { parseQuery } = await fromDist<typeof import("../../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);

const time = async (fn: () => Promise<unknown>) => {
  const start = performance.now();
  await fn();
  return performance.now() - start;
};

/**
 * Times the exact vector scan alone, building the query vector, and the whole hybrid
 * ranking, `rounds` times per query after a warm-up round.
 */
export async function sampleLatency(
  app: INestApplicationContext,
  ranker: SearchRanker,
  queries: { query: string }[],
  rounds: number,
) {
  const authors = app.get(AuthorResolver);
  const vectors = app.get(VectorSearchService);
  const queryVectors = app.get(QueryVectorService);

  /** Everything one query needs, prepared once (parse, author, query vector). */
  const prepared = [];
  for (const { query } of queries) {
    const parse = parseQuery(query);
    const author = parse.authorText ? await authors.resolve(parse.authorText) : null;
    const built = await queryVectors.build(parse);
    prepared.push({
      query,
      parse,
      ctx: { authorId: author?.id ?? null, excludeWorkIds: built.excludeWorkIds },
      vector: built.vector,
    });
  }

  const samples = {
    vectorScan: [] as number[],
    queryVector: [] as number[],
    hybrid: [] as number[],
  };
  for (let round = 0; round <= rounds; round++) {
    const record = round > 0; // round 0 warms caches, connections and the model
    for (const p of prepared) {
      const vector = p.vector;
      const scan = vector ? await time(() => vectors.search(vector, p.parse.hard, p.ctx)) : null;
      const qv = await time(() => queryVectors.build(p.parse));
      const full = await time(() => ranker.rankForEval(p.query, "hybrid"));
      if (!record) continue;
      if (scan !== null) samples.vectorScan.push(scan);
      samples.queryVector.push(qv);
      samples.hybrid.push(full);
    }
  }
  return samples;
}
