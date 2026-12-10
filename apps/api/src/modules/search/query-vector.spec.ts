import { blendQueryVector, LIKE_WEIGHT, parseVector } from "./query-vector.js";

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

describe("blendQueryVector", () => {
  const hobbit = [1, 0, 0];
  const adults = [0, 1, 0];

  it("uses the book's vector alone when there is no other text", () => {
    expect(blendQueryVector(hobbit, null)).toEqual(hobbit);
  });

  it("leans toward the book, nudged by the text, and stays unit length", () => {
    const v = blendQueryVector(hobbit, adults);
    expect(Math.hypot(...v)).toBeCloseTo(1, 12);
    expect(dot(v, hobbit)).toBeGreaterThan(dot(v, adults));
    expect(v[1]! / v[0]!).toBeCloseTo((1 - LIKE_WEIGHT) / LIKE_WEIGHT, 12);
  });

  it("refuses vectors of different sizes", () => {
    expect(() => blendQueryVector([1, 0], [1, 0, 0])).toThrow("dimensions");
  });

  it("parses pgvector's text form", () => {
    expect(parseVector("[0.5,-0.25,1]")).toEqual([0.5, -0.25, 1]);
    expect(() => parseVector('["a"]')).toThrow();
  });
});
