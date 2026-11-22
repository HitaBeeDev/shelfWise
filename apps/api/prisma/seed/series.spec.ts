import { SERIES } from "./series.js";

/** ★ The hand-checked series (CHECKLIST 25.2, 25.5) stay consistent. */
describe("series seed", () => {
  it.each(SERIES.map((s) => [s.slug, s] as const))("%s", (_slug, series) => {
    const volumes = series.works.filter((w) => w.position !== undefined);
    const positions = volumes.map((w) => w.position!);
    expect(new Set(positions).size).toBe(positions.length);
    expect(positions.every((p) => Number.isInteger(p) && p >= 1)).toBe(true);
    // Reading order on every volume or on none, a permutation of distinct places.
    const reading = volumes.map((w) => w.reading);
    if (reading.some((r) => r !== undefined)) {
      expect(reading.every((r) => r !== undefined && r >= 1)).toBe(true);
      expect(new Set(reading).size).toBe(reading.length);
    }
    for (const work of series.works) {
      // A box set holds numbers and has none itself.
      if (work.covers) {
        expect(work.position).toBeUndefined();
        expect(work.reading).toBeUndefined();
        expect(work.covers.length).toBeGreaterThan(1);
      }
      if (work.position === undefined) expect(work.reading).toBeUndefined();
    }
    expect(new Set(series.works.map((w) => w.key)).size).toBe(series.works.length);
  });

  it("puts the Hunger Games prequels first in reading order, and the box set holds 1–3", () => {
    const hg = SERIES.find((s) => s.slug === "the-hunger-games")!;
    const byReading = hg.works
      .filter((w) => w.reading)
      .sort((a, b) => a.reading! - b.reading!)
      .map((w) => w.position);
    expect(byReading).toEqual([4, 5, 1, 2, 3]);
    expect(hg.works.find((w) => w.covers)?.covers).toEqual([1, 2, 3]);
  });
});
