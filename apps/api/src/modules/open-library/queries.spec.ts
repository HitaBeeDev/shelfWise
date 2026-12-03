import {
  carriesAny,
  DISCOVER_SHELVES,
  genreOf,
  searchParams,
  selfPublished,
  subjectsFor,
} from "./queries.js";

const NOW = new Date("2026-12-03T12:00:00Z");
const q = (params: URLSearchParams) => params.get("q") ?? "";

describe("searchParams", () => {
  it("browses recent books in one language by default, most read first", () => {
    const params = searchParams({ language: "de", sort: "popular", page: 2, limit: 24 }, NOW);
    expect(q(params)).toBe(
      'format:(paperback OR softcover OR taschenbuch OR taschenbuchausgabe OR broschiert OR broschierte OR kartoniert OR kartonierte OR klappenbroschur OR broschur OR hardcover OR hardback OR gebunden OR gebundene) AND language:ger AND first_publish_year:[2020 TO 2026] -subject:"manga" -subject:"comic books, strips, etc" -subject:"graphic novels"',
    );
    expect(params.get("lang")).toBe("de");
    expect(params.get("sort")).toBe("readinglog");
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("24");
    expect(params.get("fields")).toContain("editions.cover_i");
  });

  it("searches a genre's subjects, and a parent's children's", () => {
    expect(
      q(searchParams({ genre: "mystery", sort: "popular", page: 1, limit: 24 }, NOW)),
    ).toContain(
      'subject:("detective and mystery stories" OR "crime" OR "mystery" OR "krimi" OR "kriminalroman")',
    );
    expect(subjectsFor("fiction")).toEqual(expect.arrayContaining(["fantasy", "romance", "krimi"]));
    expect(subjectsFor("cookbooks")).toBeNull();
  });

  it("allows both languages with an English edition preferred", () => {
    const params = searchParams({ sort: "popular", page: 1, limit: 24 }, NOW);
    expect(q(params)).toContain("language:(eng OR ger)");
    expect(params.get("lang")).toBe("en");
  });

  it("filters on the work's first publication, not the edition's", () => {
    const params = searchParams(
      { firstPublishedFrom: 2025, sort: "newest", page: 1, limit: 24 },
      NOW,
    );
    expect(q(params)).toContain("first_publish_year:[2025 TO 2026]");
    expect(q(params)).toContain("readinglog_count:[3 TO *]");
    expect(params.get("sort")).toBe("new");
  });

  it("finds books of any age by title, author or ISBN, and classics without a floor", () => {
    expect(
      q(searchParams({ title: "jane eyre", sort: "popular", page: 1, limit: 24 }, NOW)),
    ).not.toContain("first_publish_year");
    expect(
      q(searchParams({ isbn: "978-3-423-28412-7", sort: "popular", page: 1, limit: 1 }, NOW)),
    ).toMatch(/^isbn:9783423284127 /);
    expect(
      q(searchParams({ genre: "classics", sort: "popular", page: 1, limit: 24 }, NOW)),
    ).not.toContain("first_publish_year");
    const byAuthor = searchParams(
      { author: "Sally Rooney", sort: "popular", page: 1, limit: 24 },
      NOW,
    );
    expect(byAuthor.get("author")).toBe("Sally Rooney");
  });

  it("can't be broken out of with query syntax in shopper text", () => {
    const params = searchParams(
      { text: 'cozy "winter" (mystery) OR *:*', sort: "popular", page: 1, limit: 24 },
      NOW,
    );
    expect(q(params)).toMatch(/^\(cozy winter mystery\) AND /);
    expect(params.has("sort")).toBe(false); // words rank by match, not popularity
  });
});

describe("print editions and shelves", () => {
  it("asks only for print editions that state their format, or one format", () => {
    expect(
      q(searchParams({ format: "HARDCOVER", sort: "popular", page: 1, limit: 24 }, NOW)),
    ).toMatch(/^format:\(hardcover OR hardback OR gebunden OR gebundene\) AND /);
  });

  it("matches a Discover shelf's subjects, and non-fiction's psychology and philosophy", () => {
    const ideas = DISCOVER_SHELVES.find((s) => s.key === "ideas")!;
    expect(
      q(searchParams({ subjects: ideas.subjects, sort: "popular", page: 1, limit: 5 }, NOW)),
    ).toContain('"philosophy"');
    expect(DISCOVER_SHELVES).toHaveLength(6);
    expect(subjectsFor("non-fiction")).toEqual(
      expect.arrayContaining(["psychology", "philosophy"]),
    );
    expect(genreOf(["Psychology", "Self-help"], null)).toBe("non-fiction");
  });

  it("opens Discover on fiction, crime, a life, speculative and ideas; romance on its own shelf", () => {
    expect(DISCOVER_SHELVES.map((s) => s.key)).toEqual([
      "modern-fiction",
      "crime",
      "lives",
      "speculative",
      "ideas",
      "romance",
    ]);
    const crime = DISCOVER_SHELVES.find((s) => s.key === "crime")!;
    expect(
      q(
        searchParams(
          {
            subjects: crime.subjects,
            excludeSubjects: crime.without,
            sort: "popular",
            page: 1,
            limit: 8,
          },
          NOW,
        ),
      ),
    ).toMatch(/ -subject:"romance"$/);
    for (const shelf of DISCOVER_SHELVES.filter((s) => s.key !== "romance")) {
      expect(carriesAny(["Fiction, romance, general"], shelf.exclude)).toBe(true);
    }
  });
});

describe("carriesAny", () => {
  it("matches whole words inside longer subjects, case ignored", () => {
    expect(carriesAny(["Dark Romance"], ["romance"])).toBe(true);
    expect(carriesAny(["Young adult fiction, romance, contemporary"], ["romance"])).toBe(true);
    expect(carriesAny(["Nonfiction"], ["fiction"])).toBe(false);
    expect(carriesAny(["Romantic comedy"], ["romance"])).toBe(false);
    expect(carriesAny(undefined, ["romance"])).toBe(false);
  });
});

describe("selfPublished", () => {
  it("names the self-publishing platforms, not publishers that contain the words", () => {
    expect(selfPublished("Independently Published")).toBe(true);
    expect(selfPublished("Notion Press")).toBe(true);
    expect(selfPublished("Penguin Press")).toBe(false);
    expect(selfPublished(null)).toBe(false);
  });
});

describe("genreOf", () => {
  it("takes the first shop genre the subjects name", () => {
    expect(genreOf(["Fiction", "Fantasy", "Romance"], null)).toBe("fantasy");
    expect(genreOf(["Kriminalroman"], null)).toBe("mystery");
  });
  it("falls back to the genre browsed, then to fiction for a novel, else none", () => {
    expect(genreOf(["Friendship"], "fiction")).toBe("fiction");
    expect(genreOf(["Friendship", "Young adult fiction"], null)).toBe("fiction");
    expect(genreOf(["Cooking"], null)).toBeNull();
  });
});
