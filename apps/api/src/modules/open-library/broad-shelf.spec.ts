import { broadShelfOf, SHELVE_MARGIN } from "./broad-shelf.js";

const centroids = { fiction: [1, 0, 0], "non-fiction": [0, 1, 0] };

describe("broadShelfOf", () => {
  it("picks the shelf with a clear lead", () => {
    expect(broadShelfOf([0.9, 0.1, 0], centroids)).toBe("fiction");
    expect(broadShelfOf([0.1, 0.9, 0.2], centroids)).toBe("non-fiction");
  });

  it("leaves a book unshelved when neither leads by the margin", () => {
    expect(broadShelfOf([0.7, 0.68, 0], centroids)).toBeNull();
    expect(SHELVE_MARGIN).toBeGreaterThanOrEqual(0.04);
  });
});
