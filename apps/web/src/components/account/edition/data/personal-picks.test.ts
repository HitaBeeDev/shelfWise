import type { PersonalShelf } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { book } from "./edition-fixtures/book";
import { personalPicks } from "./personal-picks";

describe("personalPicks", () => {
  it("takes recommendations only, never the reader's history, each work once, in stock", () => {
    const shelves = [
      { kind: "RECENTLY_VIEWED", books: [{ book: book("r"), reason: { type: "recent" } }] },
      {
        kind: "PICKED_FOR_YOU",
        books: [
          { book: book("p"), reason: { type: "interest", genre: "Fantasy" } },
          { book: book("x", { stock: 0 }), reason: { type: "interest", genre: "Fantasy" } },
        ],
      },
      {
        kind: "MORE_BY_AUTHORS",
        books: [{ book: book("p"), reason: { type: "liked", title: "T" } }],
      },
    ] as PersonalShelf[];
    expect(personalPicks(shelves).map((p) => p.book.id)).toEqual(["p"]);
  });
});
