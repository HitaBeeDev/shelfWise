import type { SearchMode } from "../../src/modules/search/candidate-lists.service.ts";
import type { SearchRanker } from "../../src/modules/search/search-ranker.service.ts";
import { fromDist } from "../support/eval-app.ts";
import type { EvalCatalog } from "./catalog.ts";
import type { EvalQuery } from "./labels.ts";
import { kindOf, noViolations, type ViolationCounts, type ViolationKind } from "./violations.ts";

const { hardViolations } = await fromDist<
  typeof import("../../src/modules/search/hard-violations.ts")
>("modules/search/hard-violations.js");
const { ndcgAtK, recallAtK, reciprocalRank } = await fromDist<
  typeof import("../../src/modules/search/eval-metrics.ts")
>("modules/search/eval-metrics.js");

export const MODES: SearchMode[] = ["keyword", "vector", "hybrid"];
export const K = 10;

export interface EvalRow {
  id: string;
  recall: number | null;
  rr: number;
  ndcg: number | null;
  top: string[];
  /** Results in the whole ranked list breaking a labelled constraint, by kind. */
  violations: ViolationCounts;
  /** "title (kind)" for each, to find them quickly. */
  violating: string[];
}

/** One labelled query in one mode: ranking metrics on works, violations on every edition. */
export async function evaluate(
  ranker: SearchRanker,
  catalog: EvalCatalog,
  q: EvalQuery,
  mode: SearchMode,
  labelled: { authorId: string | null; reachable: Record<string, number> },
): Promise<{ row: EvalRow; checked: number }> {
  const { author: _author, ...labelledHard } = q.expect;
  const excluded = new Set(q.exclude ?? []);
  const { ranked } = await ranker.rankForEval(q.query, mode);
  const works: string[] = [];
  for (const result of ranked) {
    const key = catalog.workKeyOf.get(result.edition.id);
    if (key && !works.includes(key)) works.push(key);
  }
  const violations = noViolations();
  const violating: string[] = [];
  for (const result of ranked) {
    const book = catalog.bookOf.get(result.edition.id);
    const kinds = book
      ? hardViolations(book, labelledHard, { authorId: labelled.authorId }).map(kindOf)
      : (["stock"] as ViolationKind[]); // deleted meanwhile: not sellable
    if (excluded.has(catalog.workKeyOf.get(result.edition.id) ?? "")) kinds.push("other");
    for (const kind of new Set(kinds)) {
      violations[kind]++;
      violating.push(`${result.edition.slug} (${kind})`);
    }
  }
  const { reachable } = labelled;
  const row = {
    id: q.id,
    recall: recallAtK(works, reachable, K),
    rr: reciprocalRank(works, reachable, K),
    ndcg: ndcgAtK(works, reachable, K),
    top: works.slice(0, K),
    violations,
    violating,
  };
  return { row, checked: ranked.length };
}
