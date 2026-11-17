import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BookSeed } from "@shelfwise/shared";

import { type AwardRow, awardsFromRows, awardsQuery, withAwards } from "./awards.ts";

const row = (ol: string, kind: string, label: string, year?: string): AwardRow => ({
  ol: { value: ol },
  kind: { value: kind },
  awardLabel: { value: label },
  ...(year ? { year: { value: year } } : {}),
});

describe("awards from Wikidata (real rows)", () => {
  it("wins first, then by year (Ender's Game)", () => {
    const awards = awardsFromRows([
      row("OL49488W", "nominated", "Locus Award for Best Science Fiction Novel", "1986"),
      row("OL49488W", "won", "Nebula Award for Best Novel", "1986"),
      row("OL49488W", "won", "Hugo Award for Best Novel", "1986"),
    ]).get("OL49488W");
    assert.deepEqual(awards, [
      { name: "Hugo Award for Best Novel", result: "won", year: 1986 },
      { name: "Nebula Award for Best Novel", result: "won", year: 1986 },
      { name: "Locus Award for Best Science Fiction Novel", result: "nominated", year: 1986 },
    ]);
  });

  it("leaves out awards with no name, duplicates, and a nomination the win already says", () => {
    const awards = awardsFromRows([
      row("OL40873W", "won", "Q137449821", "2009"),
      row("OL2965102W", "nominated", "Booker Prize", "2003"),
      row("OL2965102W", "nominated", "Booker Prize", "2003"),
      row("OL2965102W", "won", "Hugo Award for Best Novel", "2003"),
      row("OL2965102W", "nominated", "Hugo Award for Best Novel"),
    ]);
    assert.equal(awards.has("OL40873W"), false);
    assert.deepEqual(awards.get("OL2965102W"), [
      { name: "Hugo Award for Best Novel", result: "won", year: 2003 },
      { name: "Booker Prize", result: "nominated", year: 2003 },
    ]);
  });

  it("keeps an award without a year, and refuses anything but work keys in the query", () => {
    assert.deepEqual(awardsFromRows([row("OL1W", "won", "Carnegie Medal")]).get("OL1W"), [
      { name: "Carnegie Medal", result: "won", year: null },
    ]);
    assert.match(awardsQuery(["OL1W", "OL2W"]), /VALUES \?ol \{ "OL1W" "OL2W" \}/);
    assert.throws(() => awardsQuery(['OL1W" } ?x ?y ?z . {']), /work key/);
  });

  it("puts a work's awards on every edition, merged duplicate keys included", () => {
    const book = (isbn: string, key: string | null) =>
      ({
        isbn,
        work: { title: "W", openLibraryKey: key, firstPublishedYear: null, awards: [] },
      }) as unknown as BookSeed;
    const perWork = new Map([
      ["OL1W", [{ name: "Hugo Award for Best Novel", result: "won" as const, year: 1986 }]],
      ["OL9W", [{ name: "Carnegie Medal", result: "nominated" as const, year: null }]],
    ]);
    const out = withAwards([book("a", "OL1W"), book("b", "OL1W"), book("c", null)], perWork, [
      { from: ["OL9W"], into: "OL1W" },
    ]);
    assert.deepEqual(
      out.map((b) => b.work.awards.map((a) => a.name)),
      [
        ["Hugo Award for Best Novel", "Carnegie Medal"],
        ["Hugo Award for Best Novel", "Carnegie Medal"],
        [],
      ],
    );
  });

  it("drops a year from before the book came out, keeping the award (The Road)", () => {
    const road = {
      isbn: "x",
      work: { title: "The Road", openLibraryKey: "OL40873W", firstPublishedYear: 2006, awards: [] },
    } as unknown as BookSeed;
    const perWork = awardsFromRows([
      row("OL40873W", "won", "Tähtivaeltaja Award", "2001"),
      row("OL40873W", "won", "Pulitzer Prize for Fiction", "2007"),
    ]);
    assert.deepEqual(withAwards([road], perWork)[0]!.work.awards, [
      { name: "Pulitzer Prize for Fiction", result: "won", year: 2007 },
      { name: "Tähtivaeltaja Award", result: "won", year: null },
    ]);
  });
});
