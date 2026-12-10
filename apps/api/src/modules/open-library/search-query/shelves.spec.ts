import { searchParams } from "../queries.js";
import { DISCOVER_SHELVES, selfPublished } from "./discover-shelves.js";
import { carriesAny, genreOf, subjectsFor } from "./subjects.js";

const NOW = new Date("2026-12-03T12:00:00Z");
const q = (params: URLSearchParams) => params.get("q") ?? "";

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
