import { today, writeEvalResults } from "../support/generated-output.ts";
import type { nonsenseDistances, relevantDistances } from "./distances.ts";
import type { measureEvidenceRule } from "./evidence-rule.ts";
import { floorTable, quantile, round } from "./stats.ts";

interface FloorMeasurements extends Awaited<ReturnType<typeof relevantDistances>> {
  nonsense: Awaited<ReturnType<typeof nonsenseDistances>>;
  evidenceRule: Awaited<ReturnType<typeof measureEvidenceRule>>;
}

/** Writes search-eval/floor.json and prints the tables the floor is chosen from. */
export function writeFloorReport({
  distances,
  bestRelevant,
  nonsense,
  evidenceRule,
}: FloorMeasurements) {
  const all = distances.map((r) => r.distance);
  const table = floorTable(all, bestRelevant, nonsense);

  const report = {
    $comment:
      "pnpm search:floor (apps/api/scripts/search-floor.ts): cosine distances of labelled relevant books in the vector list vs the nearest book for nonsense queries. Decides MAX_UNSUPPORTED_VECTOR_DISTANCE (relevance-floor.ts): queries without other evidence keep vector hits only if the nearest is within it.",
    measuredAt: today(),
    relevant: {
      hits: all.length,
      queries: bestRelevant.length,
      p50: round(quantile(all, 0.5)),
      p90: round(quantile(all, 0.9)),
      p99: round(quantile(all, 0.99)),
      max: round(Math.max(...all)),
      bestPerQueryMax: round(Math.max(...bestRelevant)),
    },
    nonsense: {
      queries: nonsense.length,
      nearestMin: round(Math.min(...nonsense.map((n) => n.nearest))),
      nearestMedian: round(
        quantile(
          nonsense.map((n) => n.nearest),
          0.5,
        ),
      ),
      each: nonsense.map((n) => ({ query: n.query, nearest: round(n.nearest) })),
    },
    floors: table,
    evidenceRule,
    farthestRelevant: [...distances]
      .sort((a, b) => b.distance - a.distance)
      .slice(0, 10)
      .map((r) => ({ ...r, distance: round(r.distance) })),
  };
  writeEvalResults("floor.json", report);
  console.log(
    JSON.stringify(
      { relevant: report.relevant, nonsense: { ...report.nonsense, each: undefined } },
      null,
      2,
    ),
  );
  console.table(table);
  console.table(report.nonsense.each);
  console.table(report.farthestRelevant);
  console.log(JSON.stringify(report.evidenceRule, null, 2));
}
