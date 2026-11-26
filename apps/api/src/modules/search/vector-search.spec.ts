import { readdirSync, readFileSync } from "node:fs";

import type { EmbeddingService } from "../../embeddings/embedding.service.js";
import type { Prisma } from "../../generated/prisma/client.js";
import type { PrismaService } from "../../prisma/prisma.service.js";
import { parseQuery } from "./parse-query.js";
import { VECTOR_LIMIT, VectorSearchService } from "./vector-search.service.js";

describe("VectorSearchService", () => {
  const queryRaw = vi.fn();
  const service = new VectorSearchService(
    { $queryRaw: queryRaw } as unknown as PrismaService,
    { model: "m@128", dimensions: 3 } as unknown as EmbeddingService,
  );

  beforeEach(() => vi.clearAllMocks());

  it("filters first, ranks by cosine distance, current model only, everything bound", async () => {
    queryRaw.mockResolvedValue([
      { id: "a", distance: 0.1 },
      { id: "b", distance: "0.3" },
    ]);
    const hits = await service.search([1, 0, 0], parseQuery("under €15 auf Deutsch").hard, {
      excludeWorkIds: ["w"],
    });
    expect(hits).toEqual([
      { id: "a", distance: 0.1 },
      { id: "b", distance: 0.3 },
    ]);
    // One composed statement: the hard filters are bound parameters inside it.
    const sql = queryRaw.mock.calls[0]![0] as Prisma.Sql;
    expect(sql.text).toContain("<=>");
    expect(sql.text).toMatch(/ORDER BY distance, p\.id\s+LIMIT/);
    expect(sql.text).toContain("e.model =");
    expect(sql.text).not.toMatch(/1499|'de'/);
    expect(sql.values).toEqual(["[1,0,0]", "m@128", 1499, "de", "w", VECTOR_LIMIT]);
  });

  it("explains exactly the query it runs", async () => {
    queryRaw.mockResolvedValue([{ "QUERY PLAN": "Limit" }, { "QUERY PLAN": "  ->  Sort" }]);
    expect(await service.explain([1, 0, 0], { priceMaxCents: 1500 })).toBe("Limit\n  ->  Sort");
    const sql = queryRaw.mock.calls[0]![0] as Prisma.Sql;
    expect(sql.text).toMatch(
      /^EXPLAIN \(ANALYZE, BUFFERS\)\s+SELECT p\.id::text, \(e\.embedding <=>/,
    );
    expect(sql.values).toEqual(["[1,0,0]", "m@128", 1500, VECTOR_LIMIT]);
  });

  it("refuses a query vector of the wrong size", async () => {
    await expect(service.search([1, 0], {})).rejects.toThrow("dimensions");
    expect(queryRaw).not.toHaveBeenCalled();
  });
});

describe("exact scan", () => {
  it("has no approximate vector index (HNSW/IVFFlat would filter after the nearest ~40)", () => {
    const dir = new URL("../../../prisma/migrations/", import.meta.url);
    const migrations = readdirSync(dir).filter((name) => !name.endsWith(".toml"));
    const sql = migrations
      .map((name) => readFileSync(new URL(`${name}/migration.sql`, dir), "utf8"))
      .join("\n");
    // If one is ever added (CHECKLIST deferred HNSW item), VectorSearchService must set
    // `SET LOCAL hnsw.iterative_scan = relaxed_order` in a transaction first.
    expect(sql).not.toMatch(/USING\s+(hnsw|ivfflat)/i);
  });
});
