import { authorSearchResponseSchema } from "@shelfwise/shared";

import { setup } from "./admin-tools.fixture.js";

describe("admin tools (database) · authors", () => {
  const { api, authorIds, tag } = setup();

  describe("GET /admin/authors", () => {
    const search = async (q: string) =>
      authorSearchResponseSchema
        .parse(
          (
            await api()
              .get(`/api/v1/admin/authors?q=${encodeURIComponent(q)}`)
              .expect(200)
          ).body,
        )
        .items.filter((a) => authorIds.includes(a.id))
        .map((a) => a.name);

    it("★ puts the exact name first, then names containing it", async () => {
      // Then close spellings: "Ottilie Quillon" shares a name, so it may follow.
      expect((await search(`Quillon Varbeck ${tag}`)).slice(0, 2)).toEqual([
        `Quillon Varbeck ${tag}`,
        `Quillon Varbecker ${tag}`,
      ]);
      expect((await search(`quillon`)).length).toBe(3);
    });

    it("★ tolerates a typo", async () => {
      expect((await search(`Quilon Varbeck ${tag}`))[0]).toBe(`Quillon Varbeck ${tag}`);
    });

    it("needs a query", async () => {
      await api().get("/api/v1/admin/authors").expect(400);
    });
  });
});
