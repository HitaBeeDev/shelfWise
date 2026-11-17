import { searchResponseSchema } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

/*
 * ★ Contract changes vs. open tabs (docs/DEPLOYMENT.md "Contract changes"): a tab opened
 * before a deploy runs the old website code for hours against the new API. A search
 * answer with a chip this code doesn't know must still parse; anything else stays strict.
 */

const response = (chips: unknown[], items: unknown[] = []) => ({
  searchId: "00000000-0000-4000-8000-000000000000",
  query: "a short cozy mystery",
  interpreted: {
    parsed: {
      hard: { genre: "mystery" },
      soft: { preferShort: true, preferHardcover: false },
      semanticText: "cozy",
    },
    chips,
    likeBook: null,
    author: null,
  },
  items,
  pageInfo: { page: 1, limit: 24, totalItems: 0, totalPages: 0 },
  fallback: null,
});

describe("search answers from a newer API", () => {
  it("★ drops a chip it doesn't know and shows the rest", () => {
    const parsed = searchResponseSchema.parse(
      response([
        { constraint: "genre", label: "Mystery" },
        { constraint: "mood", label: "Cozy" }, // added by a later API
      ]),
    );
    expect(parsed.interpreted.chips).toEqual([{ constraint: "genre", label: "Mystery" }]);
  });

  it("keeps every chip it knows, in order", () => {
    const chips = [
      { constraint: "price", label: "Under €15" },
      { constraint: "short", label: "Short reads first" },
      { constraint: "genre", label: "Mystery" },
    ];
    expect(searchResponseSchema.parse(response(chips)).interpreted.chips).toEqual(chips);
  });

  it("stays strict about what it acts on: a malformed result still fails", () => {
    expect(() => searchResponseSchema.parse(response([], [{ id: "x" }]))).toThrow();
  });
});
