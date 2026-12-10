import type { INestApplicationContext } from "@nestjs/common";

import type { EmbeddingService } from "../../src/embeddings/embedding.service.ts";
import { fromDist } from "../support/eval-app.ts";

const { VectorSearchService } = await fromDist<
  typeof import("../../src/modules/search/vector-search.service.ts")
>("modules/search/vector-search.service.js");
const { parseQuery } = await fromDist<typeof import("../../src/modules/search/parse-query.ts")>(
  "modules/search/parse-query.js",
);

export const STRICT_QUERY = "Krimi unter 12 Euro auf Deutsch unter 300 Seiten";

/** The 384-number query vector is noise in a plan: shortened. */
const shorten = (plan: string) =>
  plan.replace(/'\[[-\d.,e]+\]'::vector/g, "'[…384 numbers…]'::vector");

/** EXPLAIN ANALYZE of the vector query, unfiltered and with strict filters. */
export async function vectorPlans(app: INestApplicationContext, embeddings: EmbeddingService) {
  const vectors = app.get(VectorSearchService);
  const [krimi] = await embeddings.embed(["ein spannender Krimi"]);
  const strict = parseQuery(STRICT_QUERY).hard;
  return {
    unfiltered: shorten(await vectors.explain(krimi!, {})),
    strict: shorten(await vectors.explain(krimi!, strict)),
  };
}

export const execTime = (plan: string) => /Execution Time: ([\d.]+) ms/.exec(plan)?.[1] ?? "?";

/** Exact unless Postgres used an approximate vector index (HNSW / IVFFlat). */
export const scanType = (plan: string) =>
  /\b(hnsw|ivfflat)\b/i.test(plan)
    ? "approximate (vector index)"
    : /Bitmap Index Scan on products_/.test(plan)
      ? "B-tree filters first, then the distance for every remaining book"
      : "a sequential scan, the distance for every book";
