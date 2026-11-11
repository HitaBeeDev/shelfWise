import { readdirSync, readFileSync } from "node:fs";

import type { EmbeddingService } from "../../embeddings/embedding.service.js";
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
      excludeWorkId: "w",
    });
    expect(hits).toEqual([
      { id: "a", distance: 0.1 },
      { id: "b", distance: 0.3 },
    ]);
    const [sql, ...values] = queryRaw.mock.calls[0]! as [TemplateStringsArray, ...unknown[]];
    const text = sql.join("?");
    expect(text).toContain("<=>");
    expect(text).toMatch(/ORDER BY distance, p\.id\s+LIMIT/);
    expect(text).toContain("e.model =");
    expect(values).toEqual(expect.arrayContaining(["[1,0,0]", "m@128", VECTOR_LIMIT]) as unknown[]);
    // The hard filters are one bound fragment: price, language and the "like X" work.
    const filters = values.find((v) => typeof v === "object" && v !== null && "values" in v) as {
      values: unknown[];
    };
    expect(filters.values).toEqual([1500, "de", "w"]);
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
