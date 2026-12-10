import { bookDetailSchema, seriesDetailSchema } from "@shelfwise/shared";

import { setup } from "./series.fixture.js";

describe("GET /series/:slug (database) · reading order", () => {
  const { api, slug, tag, bookIds, workIds } = setup();

  it("★ shows the carried volumes by number, the missing ones, box sets and companions", async () => {
    const page = seriesDetailSchema.parse(
      (await api().get(`/api/v1/series/${slug}`).expect(200)).body,
    );
    expect(page.name).toBe(`Series ${tag}`);
    expect(page.volumes.map((v) => [v.position, v.readingPosition, v.books[0]?.id])).toEqual([
      [1, 3, bookIds.one],
      [3, 5, bookIds.three],
      [5, 1, bookIds.five],
    ]);
    // 2 is withdrawn, 4 was never in the shop.
    expect(page.missing).toEqual([2, 4]);
    expect(page.hasReadingOrder).toBe(true);
    expect(page.boxSets).toEqual([
      expect.objectContaining({ workId: workIds.box, covers: [1, 2, 3] }),
    ]);
    expect(page.companions.map((c) => c.workId)).toEqual([workIds.guide]);
  });

  it("★ puts the series line on the book page (CHECKLIST 25.5)", async () => {
    const detail = async (key: keyof typeof bookIds) =>
      bookDetailSchema.parse((await api().get(`/api/v1/books/${slug}-${key}`).expect(200)).body)
        .series;
    expect(await detail("three")).toEqual({
      slug,
      name: `Series ${tag}`,
      kind: "volume",
      position: 3,
      readingPosition: 5,
      covers: [],
      volumeCount: 3,
      previous: { position: 1, title: "Work one", slug: `${slug}-one` }, // 2 is withdrawn
      next: { position: 5, title: "Work five", slug: `${slug}-five` },
      readBefore: { position: 1, title: "Work one", slug: `${slug}-one` }, // read 3rd
      readAfter: null,
    });
    expect(await detail("box")).toMatchObject({
      kind: "boxSet",
      covers: [1, 2, 3],
      next: { position: 5 },
    });
    expect(await detail("guide")).toMatchObject({ kind: "companion", previous: null });
  });

  it("404s for an unknown series", async () => {
    await api().get(`/api/v1/series/no-such-series-${tag}`).expect(404);
  });
});
