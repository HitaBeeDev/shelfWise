import { describe, expect, it } from "vitest";

import { seriesProgress } from "./series-progress";

describe("seriesProgress", () => {
  const volumes = [
    { position: 1, title: "One", slug: "one" },
    { position: 2, title: "Two", slug: "two" },
    { position: 4, title: "Four", slug: null },
    { position: 5, title: "Five", slug: "five" },
  ];

  it("says nothing to someone who owns none", () => {
    expect(seriesProgress(volumes, [3], new Set())).toBeNull();
  });

  it("counts owned of the highest number, and suggests the first gap the shop sells", () => {
    expect(seriesProgress(volumes, [3], new Set([1]))).toEqual({
      owned: 1,
      total: 5,
      next: volumes[1],
    });
    // 3 is missing from the shop and 4 has no edition: 5 is next.
    expect(seriesProgress(volumes, [3], new Set([1, 2]))?.next).toEqual(volumes[3]);
  });

  it("has no next once everything sold is owned", () => {
    expect(seriesProgress(volumes, [3], new Set([1, 2, 5]))).toMatchObject({
      owned: 3,
      next: null,
    });
  });
});
