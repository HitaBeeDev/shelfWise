import { parseQuery } from "./parse-query.js";
import {
  hasParsedIntent,
  keepVectorHits,
  MAX_UNSUPPORTED_VECTOR_DISTANCE,
} from "./relevance-floor.js";

const hits = (...distances: number[]) =>
  distances.map((distance, i) => ({ id: `b${i}`, distance }));
const none = { keywords: false, parsed: false };

describe("relevance floor", () => {
  it("★ drops vector hits that nothing backs up and that are far away (nonsense)", () => {
    expect(keepVectorHits(hits(0.843, 0.85), none)).toBe(false); // "xqzw nonexistent blorft"
    expect(keepVectorHits(hits(MAX_UNSUPPORTED_VECTOR_DISTANCE + 0.001), none)).toBe(false);
    expect(keepVectorHits([], none)).toBe(false);
  });

  it("★ keeps a close nearest book even without keywords (cross-language queries)", () => {
    expect(keepVectorHits(hits(0.28, 0.6, 0.9), none)).toBe(true); // "Bücher über den Zweiten Weltkrieg"
    expect(keepVectorHits(hits(MAX_UNSUPPORTED_VECTOR_DISTANCE), none)).toBe(true);
  });

  it("keeps far hits when keywords or a parsed intent back the query up", () => {
    expect(keepVectorHits(hits(0.9), { keywords: true, parsed: false })).toBe(true);
    expect(keepVectorHits(hits(0.9), { keywords: false, parsed: true })).toBe(true);
  });

  it("counts filters and preferences as intent, plain words not", () => {
    expect(hasParsedIntent(parseQuery("blorft unter 12 Euro"))).toBe(true);
    expect(hasParsedIntent(parseQuery("something short for a train ride"))).toBe(true);
    expect(hasParsedIntent(parseQuery("xqzw nonexistent blorft"))).toBe(false);
  });
});
