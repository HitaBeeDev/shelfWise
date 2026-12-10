import { dune, ed, editionsByWork, hobbitDe, hobbitHc, hobbitPb } from "./editions.fixture.js";
import { groupByWork } from "./group-by-work.js";
import { reciprocalRankFusion } from "./rank-fusion.js";

describe("groupByWork", () => {
  it("shows one edition per work: the cheapest that matched, with the others listed", () => {
    const fused = reciprocalRankFusion({
      vector: [{ id: "hobbit-hc" }, { id: "dune-pb" }, { id: "hobbit-pb" }],
    });
    const matched = new Map([hobbitHc, dune, hobbitPb].map((e) => [e.id, e]));
    const results = groupByWork(fused, matched, editionsByWork);
    expect(results.map((r) => r.edition.id)).toEqual(["hobbit-pb", "dune-pb"]);
    expect(results[0]!.alsoAvailableIn).toEqual([
      { slug: "hobbit-hc-slug", format: "HARDCOVER", priceCents: 2400 },
    ]); // the sold-out German edition isn't offered
    expect(results[1]!.alsoAvailableIn).toEqual([]);
  });

  it("shows the edition whose own title matched, even when another one is cheaper", () => {
    // "Der kleine Hobbit": the German edition by title, the English one only by full text
    const hobbitDeInStock = { ...hobbitDe, stock: 3, priceCents: 1500 };
    const fused = reciprocalRankFusion({
      fullText: [{ id: "hobbit-pb" }, { id: "hobbit-de" }],
      title: [{ id: "hobbit-de" }],
    });
    const matched = new Map([hobbitPb, hobbitDeInStock].map((e) => [e.id, e]));
    const [result] = groupByWork(fused, matched, editionsByWork);
    expect(result!.edition.id).toBe("hobbit-de");
    expect(result!.ranks).toEqual({ fullText: 2, title: 1 });
  });

  it("ranks a work by its best edition, not by how many editions it has", () => {
    // Dune is #1; the Hobbit's two editions are #2 and #3. Summing would put the Hobbit first.
    const fused = reciprocalRankFusion({
      vector: [{ id: "dune-pb" }, { id: "hobbit-hc" }, { id: "hobbit-pb" }],
    });
    const matched = new Map([dune, hobbitHc, hobbitPb].map((e) => [e.id, e]));
    expect(groupByWork(fused, matched, editionsByWork).map((r) => r.edition.workId)).toEqual([
      "dune",
      "hobbit",
    ]);
  });

  it("shows the hardcover when only the hardcover matched ('hardcover' query), offering the paperback", () => {
    const fused = reciprocalRankFusion({ vector: [{ id: "hobbit-hc" }] });
    const [result] = groupByWork(fused, new Map([[hobbitHc.id, hobbitHc]]), editionsByWork);
    expect(result!.edition.id).toBe("hobbit-hc");
    expect(result!.alsoAvailableIn).toEqual([
      { slug: "hobbit-pb-slug", format: "PAPERBACK", priceCents: 1200 },
    ]);
  });

  it("keeps the shown edition's ranks and the work's best score", () => {
    const fused = reciprocalRankFusion({
      vector: [{ id: "hobbit-hc" }, { id: "hobbit-pb" }],
      fullText: [{ id: "hobbit-pb" }],
    });
    const [result] = groupByWork(
      fused,
      new Map([hobbitHc, hobbitPb].map((e) => [e.id, e])),
      editionsByWork,
    );
    expect(result!.edition.id).toBe("hobbit-pb");
    expect(result!.ranks).toEqual({ vector: 2, fullText: 1 });
    expect(result!.score).toBe(Math.max(...fused.map((h) => h.score)));
  });

  it("breaks a price tie by rank, and skips hits whose details weren't loaded", () => {
    const twinA = ed("a", "twin", "PAPERBACK", 1000);
    const twinB = ed("b", "twin", "HARDCOVER", 1000);
    const fused = reciprocalRankFusion({ vector: [{ id: "b" }, { id: "gone" }, { id: "a" }] });
    const results = groupByWork(fused, new Map([twinA, twinB].map((e) => [e.id, e])), new Map());
    expect(results.map((r) => r.edition.id)).toEqual(["b"]);
  });

  it("returns nothing for no hits", () => {
    expect(groupByWork([], new Map(), new Map())).toEqual([]);
  });
});
