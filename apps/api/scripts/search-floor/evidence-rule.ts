import type { PrismaService } from "../../src/prisma/prisma.service.ts";
import { readEvalLabels } from "../support/generated-output.ts";
import type { FloorProbes } from "./probes.ts";
import { round } from "./stats.ts";

type Labels = Record<string, unknown>;

/** Every real query we have: the labelled sets, and what people typed in the shop. */
async function realQueries(prisma: PrismaService, evalQueries: string[], nonsense: string[]) {
  const eval_ = new Set<string>([
    ...evalQueries,
    ...(readEvalLabels<Labels>("multilingual.json").rows as { en: string; de: string }[]).flatMap(
      (r) => [r.en, r.de],
    ),
    ...(readEvalLabels<Labels>("like.json").queries as { query: string }[]).map((q) => q.query),
    ...(readEvalLabels<Labels>("filters.json").rows as { query: string }[]).map((r) => r.query),
  ]);
  const logged = await prisma.$queryRaw<
    { query: string }[]
  >`SELECT DISTINCT query FROM search_logs`;
  const typed = logged.map((l) => l.query).filter((q) => !nonsense.includes(q) && !eval_.has(q));
  return { eval: eval_, typed };
}

/** Which real queries the evidence rule would empty, and which nonsense it would keep. */
export async function measureEvidenceRule(
  prisma: PrismaService,
  probes: FloorProbes,
  evalQueries: string[],
  nonsense: string[],
) {
  const real = await realQueries(prisma, evalQueries, nonsense);
  const withoutEvidence: { set: string; query: string; nearest: number | null }[] = [];
  for (const [set, list] of [
    ["eval", [...real.eval]],
    ["typed in the shop", real.typed],
  ] as const) {
    for (const q of list)
      if ((await probes.evidence(q)).length === 0) {
        const hits = await probes.vectorHits(q);
        withoutEvidence.push({
          set,
          query: q,
          nearest: hits?.[0] ? round(hits[0].distance) : null,
        });
      }
  }
  const nonsenseWithEvidence: { query: string; why: string[] }[] = [];
  for (const q of nonsense) {
    const why = await probes.evidence(q);
    if (why.length) nonsenseWithEvidence.push({ query: q, why });
  }
  return {
    realQueries: real.eval.size + real.typed.length,
    evalQueries: real.eval.size,
    typedInShop: real.typed.length,
    realWithoutEvidence: withoutEvidence,
    nonsenseWithEvidence,
  };
}
