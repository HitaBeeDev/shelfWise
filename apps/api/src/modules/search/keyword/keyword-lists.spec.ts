import type { PrismaService } from "../../../prisma/prisma.service.js";
import { parseQuery } from "../parse-query.js";
import { authorTypoHits } from "./author-typo-hits.js";
import { fullTextHits } from "./full-text-hits.js";
import { titleHits } from "./title-hits.js";

describe("keyword lists", () => {
  const queryRaw = vi.fn();
  const db = { $queryRaw: queryRaw } as unknown as PrismaService;
  const hard = parseQuery("under €15 auf Deutsch").hard;

  beforeEach(() => vi.clearAllMocks());

  const call = (i: number) => {
    const [sql, ...values] = queryRaw.mock.calls[i]! as [TemplateStringsArray, ...unknown[]];
    // The first embedded SQL fragment; the author-candidate query has none.
    const filters = values.find((v) => typeof v === "object" && v !== null && "values" in v) as
      { values: unknown[] } | undefined;
    return { text: sql.join("?"), values, filters: filters?.values };
  };

  it("ranks full text with ts_rank over the same hard filters", async () => {
    queryRaw.mockResolvedValue([{ id: "a", score: "0.6" }]);
    expect(await fullTextHits(db, "cozy winter", hard, { excludeWorkIds: ["w"] })).toEqual([
      { id: "a", score: 0.6 },
    ]);
    const { text, values, filters } = call(0);
    expect(text).toContain("ts_rank(p.search_vector");
    expect(text).toContain("@@");
    expect(values).toContain("cozy:* | winter:*");
    expect(filters).toEqual([1499, "de", "w"]);
  });

  it("matches typo'd titles by trigram over the same hard filters", async () => {
    queryRaw.mockResolvedValue([{ id: "h", score: 0.83 }]);
    expect(await titleHits(db, "the hobit", hard)).toEqual([{ id: "h", score: 0.83 }]);
    const { text, values, filters } = call(0);
    expect(text).toContain("<% p.title");
    expect(values).toContain("the hobit");
    expect(filters).toEqual([1499, "de"]);
  });

  it("finds a misspelt author's books, closest name first, over the same hard filters", async () => {
    queryRaw
      .mockResolvedValueOnce([
        { id: "leo", name: "Leo Tolstoy" }, // trigram candidate, but two edits away
        { id: "jrr", name: "J.R.R. Tolkien" },
      ])
      .mockResolvedValueOnce([
        { id: "hobbit", authorId: "jrr" },
        { id: "silmarillion", authorId: "jrr" },
      ]);
    expect(await authorTypoHits(db, "Tolkein", hard)).toEqual([
      { id: "hobbit", score: 0.5 },
      { id: "silmarillion", score: 0.5 },
    ]);
    expect(call(0).text).toContain("word_similarity");
    const { text, values } = call(1);
    expect(text).toContain("pa.author_id IN");
    const bound = JSON.stringify(values); // author ids, then the hard filters
    expect(bound).toContain("jrr");
    expect(bound).not.toContain("leo");
    expect(bound).toContain("1499");
    expect(bound).toContain('"de"');
  });

  it("skips author lookup for text longer than a name, and books when no name matches", async () => {
    expect(await authorTypoHits(db, "a cozy mystery set in winter", {})).toEqual([]);
    expect(queryRaw).not.toHaveBeenCalled();
    queryRaw.mockResolvedValueOnce([{ id: "leo", name: "Leo Tolstoy" }]);
    expect(await authorTypoHits(db, "Tolkein", {})).toEqual([]);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });
});
