import type { PrismaService } from "../../prisma/prisma.service.js";
import { KeywordSearchService, toPrefixTsQuery } from "./keyword-search.service.js";
import { parseQuery } from "./parse-query.js";

describe("toPrefixTsQuery", () => {
  it.each([
    ["cozy set in winter", "cozy:* | winter:*"],
    ["gemütlicher Krimi im Winter", "gemütlicher:* | krimi:* | winter:*"],
    ["Murakami Murakami", "murakami:*"],
    ["Der Name der Rose", "name:* | rose:*"],
    // Both languages drop their filler words, so EN and DE versions stay comparable.
    ["über den Krieg und seine Folgen", "krieg:* | folgen:*"],
    ["about friendship and how they grow up", "friendship:* | grow:*"],
    ["lustiges Buch für den Strand", "lustiges:* | strand:*"],
    ["a funny book for the beach", "funny:* | beach:*"],
  ])("%s → %s", (text, query) => {
    expect(toPrefixTsQuery(text)).toBe(query);
  });

  it("keeps only letters and digits, so nothing can break to_tsquery()", () => {
    expect(toPrefixTsQuery("winter') | !& :* <-> 'x")).toBe("winter:*");
  });

  it.each(["", "in the", "a", "!!!"])("is null when nothing is left: %j", (text) => {
    expect(toPrefixTsQuery(text)).toBeNull();
  });
});

describe("KeywordSearchService", () => {
  const queryRaw = vi.fn();
  const service = new KeywordSearchService({ $queryRaw: queryRaw } as unknown as PrismaService);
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
    expect(await service.fullText("cozy winter", hard, { excludeWorkIds: ["w"] })).toEqual([
      { id: "a", score: 0.6 },
    ]);
    const { text, values, filters } = call(0);
    expect(text).toContain("ts_rank(p.search_vector");
    expect(text).toContain("@@");
    expect(values).toContain("cozy:* | winter:*");
    expect(filters).toEqual([1500, "de", "w"]);
  });

  it("matches typo'd titles by trigram over the same hard filters", async () => {
    queryRaw.mockResolvedValue([{ id: "h", score: 0.83 }]);
    expect(await service.titleTrigram("the hobit", hard)).toEqual([{ id: "h", score: 0.83 }]);
    const { text, values, filters } = call(0);
    expect(text).toContain("<% p.title");
    expect(values).toContain("the hobit");
    expect(filters).toEqual([1500, "de"]);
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
    expect(await service.authorTypo("Tolkein", hard)).toEqual([
      { id: "hobbit", score: 0.5 },
      { id: "silmarillion", score: 0.5 },
    ]);
    expect(call(0).text).toContain("word_similarity");
    const { text, values } = call(1);
    expect(text).toContain("pa.author_id IN");
    const bound = JSON.stringify(values); // author ids, then the hard filters
    expect(bound).toContain("jrr");
    expect(bound).not.toContain("leo");
    expect(bound).toContain("1500");
    expect(bound).toContain('"de"');
  });

  it("skips author lookup for text longer than a name, and books when no name matches", async () => {
    expect(await service.authorTypo("a cozy mystery set in winter", {})).toEqual([]);
    expect(queryRaw).not.toHaveBeenCalled();
    queryRaw.mockResolvedValueOnce([{ id: "leo", name: "Leo Tolstoy" }]);
    expect(await service.authorTypo("Tolkein", {})).toEqual([]);
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it("runs every list at once and skips the database when there's nothing to match", async () => {
    queryRaw.mockResolvedValue([]);
    expect(await service.search("in", {})).toEqual({
      fullText: [],
      title: [],
      originalTitle: [],
      translatedTitle: [],
      wholeOtherTitle: [],
      author: [],
      publisher: [],
      series: [],
    });
    expect(queryRaw).not.toHaveBeenCalled();
    await service.search("winter", {});
    // full text, title, other titles, author candidates, publisher candidates, series
    expect(queryRaw).toHaveBeenCalledTimes(6);
  });
});
