import type { EditionRef, WishlistItem, WishlistList } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { covers } from "./covers";
import { entryFor } from "./entry-for";
import { otherFormats } from "./other-formats";

const edition = (id: string) => ({ id }) as EditionRef;
const item = (productId: string, formats: string[] = [], bookId = productId) =>
  ({ productId, formats: formats.map(edition), book: { id: bookId } }) as WishlistItem;

describe("wishlist entries", () => {
  it("★ an any-format entry stands for every format of the title", () => {
    const anyFormat = item("hc", ["pb", "hc"], "pb");
    expect(covers(anyFormat, "pb")).toBe(true);
    expect(covers(anyFormat, "hc")).toBe(true);
    expect(covers(anyFormat, "de")).toBe(false);
    expect(covers(item("pb"), "hc")).toBe(false);
    expect(otherFormats(anyFormat).map((f) => f.id)).toEqual(["hc"]);
  });

  it("finds the entry on the first list that has it", () => {
    const lists = [
      { id: "main", items: [item("x")] },
      { id: "gifts", items: [item("hc", ["pb", "hc"])] },
    ] as WishlistList[];
    expect(entryFor(lists, "pb")?.list.id).toBe("gifts");
    expect(entryFor(lists, "x")?.list.id).toBe("main");
    expect(entryFor(lists, "none")).toBeNull();
  });
});
