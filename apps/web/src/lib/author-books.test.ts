import type { ProductSummary } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { groupAuthorBooks } from "./author-books";

const book = (id: string, workId: string) => ({ id, workId }) as ProductSummary;

describe("groupAuthorBooks", () => {
  // Newest first, as the API sends them.
  const books = [
    book("lathe", "w-lathe"),
    book("tombs-hc", "w2"),
    book("wizard", "w1"),
    book("tombs", "w2"),
  ];

  it("puts series first in reading order, editions of a volume together, the rest after", () => {
    const groups = groupAuthorBooks(books, [
      { slug: "earthsea", name: "Earthsea", workIds: ["w1", "w2"] },
    ]);
    expect(groups.series).toEqual([
      { slug: "earthsea", name: "Earthsea", books: [books[2], books[1], books[3]] },
    ]);
    expect(groups.other.map((b) => b.id)).toEqual(["lathe"]);
  });

  it("drops a series with none of the books, and keeps everything as other without series", () => {
    expect(groupAuthorBooks(books, [{ slug: "x", name: "X", workIds: ["nope"] }]).series).toEqual(
      [],
    );
    expect(groupAuthorBooks(books, []).other).toHaveLength(4);
  });
});
