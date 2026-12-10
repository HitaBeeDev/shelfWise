import { authorSortKey } from "@shelfwise/shared";

import { isMemorySort, sortIds, type SortRow } from "./catalog-sort.js";

const row = (id: string, over: Partial<SortRow> = {}): SortRow => ({
  id,
  title: id,
  ratingCount: 0,
  firstAuthor: null,
  sold: 0,
  ...over,
});

describe("catalog sorts", () => {
  it.each([
    ["Haruki Murakami", "Murakami, Haruki"],
    ["Ursula K. Le Guin", "Le Guin, Ursula K."],
    ["Johann Wolfgang von Goethe", "Goethe, Johann Wolfgang von"],
    ["Homer", "Homer"],
    ["  J.R.R.  Tolkien ", "Tolkien, J.R.R."],
  ])("files %s under %s", (name, key) => {
    expect(authorSortKey(name)).toBe(key);
  });

  it("sorts authors by surname, German letters with their base letter, no author last", () => {
    const rows = [
      row("1", { firstAuthor: "Zoe Ärmel" }),
      row("2", { firstAuthor: "Anna Zander" }),
      row("3"),
      row("4", { firstAuthor: "Bob Amsel", title: "B" }),
      row("5", { firstAuthor: "Bob Amsel", title: "A" }),
    ];
    expect(sortIds(rows, "author")).toEqual(["5", "4", "1", "2", "3"]);
  });

  it("sorts titles A–Z ignoring case and accents, numbers by value, ties by id", () => {
    const rows = [
      row("a", { title: "zebra" }),
      row("b", { title: "Öl" }),
      row("c", { title: "Band 10" }),
      row("d", { title: "Band 2" }),
      row("e", { title: "OL" }),
    ];
    expect(sortIds(rows, "title")).toEqual(["d", "c", "b", "e", "a"]);
  });

  it("sorts bestsellers by copies sold, then by how many rated it", () => {
    const rows = [
      row("a", { sold: 1 }),
      row("b", { ratingCount: 9 }),
      row("c", { sold: 3 }),
      row("d"),
    ];
    expect(sortIds(rows, "bestselling")).toEqual(["c", "a", "b", "d"]);
  });

  it("leaves the other sorts to Postgres", () => {
    expect(["bestselling", "title", "author"].every((s) => isMemorySort(s as never))).toBe(true);
    expect(isMemorySort("price_asc")).toBe(false);
  });
});
