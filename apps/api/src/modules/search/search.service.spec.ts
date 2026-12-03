import { searchQuerySchema, searchResponseSchema } from "@shelfwise/shared";

import type { PrismaService } from "../../prisma/prisma.service.js";
import type { GenresService } from "../genres/genres.service.js";
import type { SearchEditionsService } from "./editions.service.js";
import type { Edition } from "./group-by-work.js";
import type { KeywordSearchService } from "./keyword-search.service.js";
import type { LiveCandidatesService } from "./live-candidates.js";
import { parseQuery } from "./parse-query.js";
import type { PopularBooksService } from "./popular-books.service.js";
import type { QueryVectorService } from "./query-vector.service.js";
import type { RerankedResult } from "./rerank.js";
import { matchReasons, SearchService } from "./search.service.js";
import type { CachedSearch, SearchCache } from "./search-cache.js";
import type { SearchLogService } from "./search-log.service.js";
import type { Vocabulary } from "./spelling.js";
import type { SpellingService } from "./spelling.service.js";
import type { VectorSearchService } from "./vector-search.service.js";

const id = (n: number) => `0190a000-0000-7000-8000-${String(n).padStart(12, "0")}`;

function edition(n: number, overrides: Partial<Edition> = {}): Edition {
  return {
    id: id(n),
    workId: id(100 + n),
    slug: `book-${n}`,
    format: "PAPERBACK",
    priceCents: 1000,
    stock: 5,
    pages: 300,
    ratingAvg: 0,
    ratingCount: 0,
    ...overrides,
  };
}

/** What the guard and summaries read back for a book. */
function row(e: Edition, overrides: Record<string, unknown> = {}) {
  return {
    id: e.id,
    slug: e.slug,
    workId: e.workId,
    title: `Book ${e.slug}`,
    authorNames: "A",
    format: e.format,
    language: "de",
    pages: e.pages,
    priceCents: e.priceCents,
    stock: e.stock,
    isActive: true,
    publishedYear: 2000,
    coverId: null,
    ratingAvg: 0,
    ratingCount: 0,
    genre: { id: id(900), slug: "mystery", name: "Mystery", parent: null },
    genreId: id(900),
    images: [],
    authors: [],
    ...overrides,
  };
}

describe("SearchService", () => {
  const books = [edition(1), edition(2), edition(3)];
  let rows = books.map((e) => row(e));
  const prisma = {
    $queryRaw: vi.fn(),
    product: {
      findMany: vi.fn(({ where }: { where: { id: { in: string[] } } }) =>
        Promise.resolve(rows.filter((r) => where.id.in.includes(r.id))),
      ),
    },
  };
  const queryVectors = { build: vi.fn() };
  const vectors = { search: vi.fn() };
  const keywords = { search: vi.fn() };
  const editions = {
    load: vi.fn((ids: string[]) =>
      Promise.resolve({
        matched: new Map(books.filter((b) => ids.includes(b.id)).map((b) => [b.id, b])),
        editionsByWork: new Map(books.map((b) => [b.workId, [b]])),
      }),
    ),
  };
  const popular = { popular: vi.fn(), zeroResultFallback: vi.fn() };
  /** In-memory stand-in for the Redis cache. */
  const store = new Map<string, CachedSearch>();
  const cache = {
    get: vi.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    set: vi.fn((key: string, value: CachedSearch) => {
      store.set(key, structuredClone(value));
      return Promise.resolve();
    }),
  };
  const searchLog = { record: vi.fn() };
  const vocabularyOf = (...words: string[]): Vocabulary =>
    new Map(words.map((word) => [word, { word, freq: 1 }]));
  const spelling = { vocabulary: vi.fn(() => Promise.resolve(vocabularyOf())) };
  const genre = (n: number, slug: string, name: string, bookCount = 5) => ({
    id: id(n),
    slug,
    name,
    bookCount,
    children: [],
  });
  const genres = {
    tree: vi.fn(() =>
      Promise.resolve([
        genre(900, "mystery", "Mystery & Crime"),
        genre(901, "science-fiction", "Science Fiction"),
        genre(902, "poetry", "Poetry", 0),
      ]),
    ),
  };
  const service = new SearchService(
    prisma as unknown as PrismaService,
    queryVectors as unknown as QueryVectorService,
    vectors as unknown as VectorSearchService,
    keywords as unknown as KeywordSearchService,
    editions as unknown as SearchEditionsService,
    popular as unknown as PopularBooksService,
    cache as unknown as SearchCache,
    searchLog as unknown as SearchLogService,
    spelling as unknown as SpellingService,
    genres as unknown as GenresService,
    // Live discovery off: these tests rank the shop's own books (live-candidates.spec.ts).
    {
      gather: () => Promise.resolve(0),
      byIsbn: () => Promise.resolve(false),
    } as unknown as LiveCandidatesService,
  );
  const search = (q: string, extra: Record<string, string> = {}) =>
    service.search(searchQuerySchema.parse({ q, ...extra }));

  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
    rows = books.map((e) => row(e));
    queryVectors.build.mockResolvedValue({ vector: [1, 0], likeBook: null, excludeWorkIds: [] });
    vectors.search.mockResolvedValue([
      { id: id(1), distance: 0.3 },
      { id: id(2), distance: 0.4 },
    ]);
    keywords.search.mockResolvedValue({ fullText: [{ id: id(2) }], title: [], author: [] });
    prisma.$queryRaw.mockResolvedValue([]);
  });

  it("returns ranked books and the interpretation, in the contract's shape", async () => {
    const response = await search("a cozy Krimi unter 15 Euro auf Deutsch");
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
    // #2 is in both lists, so fusion puts it first.
    expect(response.items.map((i) => i.id)).toEqual([id(2), id(1)]);
    expect(response.interpreted.chips).toEqual([
      { constraint: "price", label: "Under €15" },
      { constraint: "language", label: "In German" },
      { constraint: "genre", label: "Mystery" },
    ]);
    expect(response.interpreted.parsed).toMatchObject({
      hard: { priceMaxCents: 1499, language: "de", genre: "mystery" },
      semanticText: "cozy",
    });
    expect(response.items[0]!.matchReasons).toEqual([
      "matches your words",
      "under €15",
      "in german",
      "mystery",
    ]);
    expect(response.fallback).toBeNull();
    // Both halves searched the same text and the same hard filters.
    expect(keywords.search).toHaveBeenCalledWith("cozy", response.interpreted.parsed.hard, {
      authorId: null,
      excludeWorkIds: [],
    });
  });

  it("resolves 'by X' and 'like X' into chips, the filter context and the interpretation", async () => {
    prisma.$queryRaw.mockResolvedValue([
      { id: id(50), slug: "haruki-murakami", name: "Haruki Murakami" },
    ]);
    const likeBook = {
      id: id(60),
      slug: "hobbit",
      title: "The Hobbit",
      authorNames: "Tolkien",
      workId: id(61),
    };
    queryVectors.build.mockResolvedValue({ vector: [1, 0], likeBook, excludeWorkIds: [id(61)] });
    // The guard checks the author: these books are by the resolved author.
    rows = books.map((e) => row(e, { authors: [{ authorId: id(50) }] }));
    const response = await search("like Hobit by Murakmi");
    expect(response.interpreted.author).toEqual({
      id: id(50),
      slug: "haruki-murakami",
      name: "Haruki Murakami",
    });
    expect(response.interpreted.likeBook).toEqual({
      id: id(60),
      slug: "hobbit",
      title: "The Hobbit",
      authorNames: "Tolkien",
    });
    expect(response.interpreted.chips).toEqual([
      { constraint: "like", label: "Like: The Hobbit" },
      { constraint: "author", label: "By Haruki Murakami" },
    ]);
    expect(response.interpreted.parsed).toMatchObject({
      hard: { author: "haruki-murakami" },
      likeTitle: "The Hobbit",
    });
    expect(vectors.search).toHaveBeenCalledWith(
      [1, 0],
      {},
      { authorId: id(50), excludeWorkIds: [id(61)] },
    );
    expect(response.items[0]!.matchReasons[0]).toBe("similar to The Hobbit");
  });

  it("gives X's author's other books a vote of their own for 'like X'", async () => {
    const likeBook = {
      id: id(60),
      slug: "achilles",
      title: "The Song of Achilles",
      authorNames: "Madeline Miller",
      workId: id(61),
      authorId: id(70),
    };
    queryVectors.build.mockResolvedValue({ vector: [1, 0], likeBook, excludeWorkIds: [id(61)] });
    // The vector half ranks book 1 first; only the author list has book 2 (Circe).
    vectors.search.mockImplementation((_v, _hard, ctx: { authorId?: string }) =>
      Promise.resolve(ctx.authorId ? [{ id: id(2) }] : [{ id: id(1) }, { id: id(2) }]),
    );
    const response = await search("books like The Song of Achilles");
    expect(vectors.search).toHaveBeenCalledWith(
      [1, 0],
      {},
      { authorId: id(70), excludeWorkIds: [id(61)] },
      10,
    );
    expect(response.items.map((i) => i.id)).toEqual([id(2), id(1)]);
  });

  it("drops the chips the user removed", async () => {
    const response = await search("Krimi unter 15 Euro auf Deutsch", { ignore: "price" });
    expect(response.interpreted.chips.map((c) => c.constraint)).toEqual(["language", "genre"]);
    expect(response.interpreted.parsed.hard.priceMaxCents).toBeUndefined();
  });

  it("ranks a filters-only query by popularity, without embedding anything", async () => {
    queryVectors.build.mockResolvedValue({ vector: null, likeBook: null, excludeWorkIds: [] });
    popular.popular.mockResolvedValue([id(3), id(1)]);
    const response = await search("Krimi unter 12 Euro");
    expect(vectors.search).not.toHaveBeenCalled();
    expect(keywords.search).not.toHaveBeenCalled();
    expect(response.items.map((i) => i.id)).toEqual([id(3), id(1)]);
  });

  it("drops any result that breaks a hard constraint, as a last guard", async () => {
    rows = books.map((e) => (e.id === id(2) ? row(e, { priceCents: 1600 }) : row(e)));
    const response = await search("Krimi unter 15 Euro");
    expect(response.items.map((i) => i.id)).toEqual([id(1)]);
    expect(response.pageInfo.totalItems).toBe(1);
  });

  it("paginates the grouped results", async () => {
    vectors.search.mockResolvedValue(books.map((b, i) => ({ id: b.id, distance: 0.3 + i * 0.05 })));
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    const page2 = await search("winter", { page: "2", limit: "2" });
    expect(page2.items.map((i) => i.id)).toEqual([id(3)]);
    expect(page2.pageInfo).toEqual({ page: 2, limit: 2, totalItems: 3, totalPages: 2 });
  });

  it("falls back to popular books in budget when nothing matches", async () => {
    vectors.search.mockResolvedValue([]);
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: true,
      relaxed: ["genre"],
      productIds: [id(3)],
    });
    const response = await search("romance unter 8 Euro");
    expect(response.items).toEqual([]);
    expect(response.fallback?.relaxedSoftPreferences).toBe(true);
    expect(response.fallback?.suggestions.map((s) => s.id)).toEqual([id(3)]);
    expect(popular.zeroResultFallback.mock.calls[0]![0]).toMatchObject({ priceMaxCents: 799 });
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
  });

  it("★ offers a spelling fix only when the fixed query finds books", async () => {
    spelling.vocabulary.mockResolvedValue(vocabularyOf("sapiens", "history"));
    // Nothing for the typo; the corrected words hit book 2 by full text.
    keywords.search.mockImplementation((text: string) =>
      Promise.resolve({
        fullText: text.includes("sapiens") ? [{ id: id(2), score: 0.2 }] : [],
        title: [],
        author: [],
      }),
    );
    vectors.search.mockResolvedValue([{ id: id(1), distance: 0.9 }]);
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: false,
      relaxed: [],
      productIds: [],
    });
    const response = await search("sapins history");
    expect(response.items).toEqual([]);
    expect(response.fallback?.didYouMean).toBe("sapiens history");
    // The corrected search's book is a mystery; the far vector hits add nothing.
    expect(response.fallback?.relatedGenres.map((g) => g.slug)).toEqual(["mystery"]);
    expect(() => searchResponseSchema.parse(response)).not.toThrow();

    // A fix that finds nothing isn't offered.
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    store.clear();
    expect((await search("sapins histroy")).fallback?.didYouMean).toBeNull();
  });

  it("links the genre the query asked for, never an empty genre", async () => {
    vectors.search.mockResolvedValue([]);
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: true,
      relaxed: ["genre"],
      productIds: [],
    });
    const response = await search("Krimi unter 1 Euro");
    expect(response.fallback?.relatedGenres.map((g) => g.slug)).toEqual(["mystery"]);
    expect(response.fallback?.didYouMean).toBeNull();
  });

  it("★ shows the zero-result state when only far vector hits remain (nonsense)", async () => {
    vectors.search.mockResolvedValue(
      books.map((b, i) => ({ id: b.id, distance: 0.84 + i * 0.01 })),
    );
    keywords.search.mockResolvedValue({ fullText: [], title: [], author: [] });
    popular.zeroResultFallback.mockResolvedValue({
      relaxedSoftPreferences: false,
      relaxed: [],
      productIds: [id(3)],
    });
    const response = await search("xqzw nonexistent blorft");
    expect(response.items).toEqual([]);
    expect(response.pageInfo.totalItems).toBe(0);
    // Far nearest books: no made-up genres.
    expect(response.fallback?.relatedGenres).toEqual([]);
    expect(response.fallback?.suggestions.map((s) => s.id)).toEqual([id(3)]);
    expect(() => searchResponseSchema.parse(response)).not.toThrow();
  });

  it("keeps far vector hits when a keyword match backs the query up", async () => {
    vectors.search.mockResolvedValue([{ id: id(1), distance: 0.9 }]);
    keywords.search.mockResolvedValue({
      fullText: [{ id: id(2), score: 0.1 }],
      title: [],
      author: [],
    });
    const response = await search("winter");
    expect(response.items.map((i) => i.id).sort()).toEqual([id(1), id(2)].sort());
  });

  it("serves a repeat search from the cache, with a fresh searchId", async () => {
    const first = await search("Krimi unter 15 Euro auf Deutsch");
    vi.clearAllMocks();
    const second = await search("krimi  unter 15€ auf Deutsch"); // same meaning, other words
    expect(vectors.search).not.toHaveBeenCalled();
    expect(keywords.search).not.toHaveBeenCalled();
    expect(second.items).toEqual(first.items);
    expect(second.query).toBe("krimi  unter 15€ auf Deutsch"); // echoes this request
    expect(second.searchId).not.toBe(first.searchId);
    expect(cache.set).not.toHaveBeenCalled();
    // Logged like any search, under its own id, with the timing of this request.
    expect(searchLog.record).toHaveBeenCalledWith(second, expect.any(Number));
  });

  it("caches without the searchId and searches again for another page or filter", async () => {
    await search("Krimi unter 15 Euro");
    expect(cache.set.mock.calls[0]![1]).not.toHaveProperty("searchId");
    vi.clearAllMocks();
    await search("Krimi unter 15 Euro", { page: "2" });
    await search("Krimi unter 15 Euro", { ignore: "price" });
    expect(vectors.search).toHaveBeenCalledTimes(2);
  });
});

describe("matchReasons", () => {
  const result = (boosts: RerankedResult["boosts"]) =>
    ({ ranks: { vector: 1 }, boosts }) as unknown as RerankedResult;

  it("lists filters for every result, but a soft preference only where it applied", () => {
    const parse = parseQuery("a short cozy mystery under €15 in English");
    expect(matchReasons(result({}), parse, null)).toEqual(["under €15", "in english", "mystery"]);
    expect(matchReasons(result({ preferShort: 0.003 }), parse, null)).toContain("short read");
  });

  it("says which title or name matched", () => {
    const parse = parseQuery("diogenes");
    const by = (ranks: Record<string, number>) =>
      matchReasons({ ranks, boosts: {} } as unknown as RerankedResult, parse, null)[0];
    expect(by({ title: 1, originalTitle: 2 })).toBe("title match");
    expect(by({ originalTitle: 1 })).toBe("original title match");
    expect(by({ translatedTitle: 1 })).toBe("translated title match");
    expect(by({ publisher: 1, fullText: 3 })).toBe("publisher match");
  });

  it("names the series and the book's number in it", () => {
    const parse = parseQuery("hunger games");
    const result = { ranks: { series: 2, vector: 4 }, boosts: {} } as unknown as RerankedResult;
    const series = { name: "The Hunger Games", position: 2 };
    expect(matchReasons(result, parse, null, series)[0]).toBe("book 2 of The Hunger Games");
    // a title match says more
    const byTitle = { ...result, ranks: { title: 1, series: 1 } } as RerankedResult;
    expect(matchReasons(byTitle, parse, null, series)[0]).toBe("title match");
  });
});
