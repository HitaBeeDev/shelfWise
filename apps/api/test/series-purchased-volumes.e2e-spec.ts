import { seriesOwnedSchema } from "@shelfwise/shared";

import { setup } from "./series.fixture.js";

describe("GET /series/:slug (database) · purchased volumes", () => {
  const fixture = setup();
  const { api, slug, userId, order, workIds, tag } = fixture;

  it("★ says which volumes the reader owns: paid orders only, a box set as its volumes", async () => {
    await api().get(`/api/v1/series/${slug}/owned`).expect(401);
    fixture.signedInUser = userId;
    const owned = async () =>
      seriesOwnedSchema.parse((await api().get(`/api/v1/series/${slug}/owned`).expect(200)).body);
    expect(await owned()).toEqual({ positions: [], workIds: [] });

    await order("CANCELLED", "five");
    await order("AUTHORIZED", "five"); // money not taken yet
    await order("DELIVERED", "box");
    await order("PAID", "guide");
    const after = await owned();
    expect(after.positions).toEqual([1, 2, 3]);
    expect([...after.workIds].sort()).toEqual([workIds.box, workIds.guide].sort());
    await api().get(`/api/v1/series/no-such-series-${tag}/owned`).expect(404);
  });
});
