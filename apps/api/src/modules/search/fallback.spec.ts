import type { PrismaService } from "../../prisma/prisma.service.js";
import { NEVER_RELAXED, relaxForFallback } from "./fallback.js";
import { parseQuery } from "./parse-query.js";
import { PopularBooksService } from "./popular-books.service.js";

describe("relaxForFallback", () => {
  it("never relaxes price, pages or language", () => {
    expect([...NEVER_RELAXED].sort()).toEqual([
      "language",
      "pagesMax",
      "priceMaxCents",
      "priceMinCents",
    ]);
    const hard = parseQuery(
      "Fantasy zwischen 10 und 14 Euro, unter 200 Seiten, auf Deutsch, gebunden, aus den 90ern",
    ).hard;
    expect(relaxForFallback(hard)).toEqual({
      hard: { priceMinCents: 1000, priceMaxCents: 1400, pagesMax: 200, language: "de" },
      relaxed: ["publishedYearMin", "publishedYearMax", "format", "genre"],
    });
  });

  it("relaxes nothing when only never-relaxed constraints are set", () => {
    expect(relaxForFallback({ priceMaxCents: 1200 })).toEqual({
      hard: { priceMaxCents: 1200 },
      relaxed: [],
    });
    expect(relaxForFallback({})).toEqual({ hard: {}, relaxed: [] });
  });
});

describe("PopularBooksService.zeroResultFallback", () => {
  const queryRaw = vi.fn().mockResolvedValue([{ id: "a" }, { id: "b" }]);
  const service = new PopularBooksService({ $queryRaw: queryRaw } as unknown as PrismaService);
  const none = { preferShort: false, preferHardcover: false };

  beforeEach(() => queryRaw.mockClear());

  it("suggests popular books on the kept filters, author and 'like X' exclusion included", async () => {
    const parse = parseQuery("romance under €8 auf Deutsch, hardcover");
    const result = await service.zeroResultFallback(parse.hard, none, {
      authorId: "author",
      excludeWorkIds: ["work"],
    });
    expect(result).toEqual({
      relaxedSoftPreferences: true,
      relaxed: ["format", "genre"],
      productIds: ["a", "b"],
    });
    const [sql, ...values] = queryRaw.mock.calls[0]! as [TemplateStringsArray, ...unknown[]];
    expect(sql.join("?")).toMatch(/DISTINCT ON \(p\.work_id\)/);
    expect(sql.join("?")).toMatch(/ORDER BY rating_count DESC, rating_avg DESC, id/);
    const filters = values.find((v) => typeof v === "object" && v !== null && "values" in v) as {
      values: unknown[];
    };
    // Price, language, author and the excluded work survive; format and genre are gone.
    expect(filters.values).toEqual([800, "de", "author", "work"]);
  });

  it("reports relaxed soft preferences even when no filter was dropped", async () => {
    const result = await service.zeroResultFallback(
      { priceMaxCents: 800 },
      { preferShort: true, preferHardcover: false },
    );
    expect(result.relaxedSoftPreferences).toBe(true);
    expect(result.relaxed).toEqual([]);
    expect(
      (await service.zeroResultFallback({ priceMaxCents: 800 }, none)).relaxedSoftPreferences,
    ).toBe(false);
  });
});
