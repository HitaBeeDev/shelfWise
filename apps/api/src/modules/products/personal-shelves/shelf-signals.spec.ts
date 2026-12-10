import { tasteAnchors } from "./shelf-signals.js";

describe("tasteAnchors", () => {
  const bought = (productId: string) => ({
    productId,
    workId: `w-${productId}`,
    title: productId,
    language: "en",
    authorIds: [],
    seriesId: null,
    seriesPosition: null,
  });
  const rated = (productId: string, rating: number) => ({
    productId,
    workId: `w-${productId}`,
    title: productId,
    authorIds: [],
    rating,
  });

  it("bought +1, a rating replaces it with stars − 3, zero dropped", () => {
    expect(
      tasteAnchors({
        bought: [bought("a"), bought("b"), bought("c")],
        rated: [rated("b", 5), rated("c", 3), rated("d", 1)],
      }).map((a) => [a.id, a.weight]),
    ).toEqual([
      ["a", 1],
      ["b", 2],
      ["d", -2],
    ]);
  });

  it("not interested is −1, unless bought or rated says otherwise", () => {
    const dismissed = (productId: string) => ({
      productId,
      workId: `w-${productId}`,
      title: productId,
    });
    expect(
      tasteAnchors({
        bought: [bought("a")],
        rated: [rated("b", 5)],
        dismissed: [dismissed("a"), dismissed("b"), dismissed("c")],
      }).map((a) => [a.id, a.weight]),
    ).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", -1],
    ]);
  });
});
