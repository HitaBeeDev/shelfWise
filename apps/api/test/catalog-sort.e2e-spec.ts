import { bookListResponseSchema } from "@shelfwise/shared";
import request from "supertest";

import { setup } from "./catalog-sort.fixture.js";

describe("GET /books sorts (database) · catalog pagination", () => {
  const fixture = setup();
  const { key, letterOf } = fixture;

  it.each([
    ["bestselling", "BCAD"],
    ["title", "DCBA"],
    ["author", "ACBD"],
  ])("★ sorts %s, one page at a time without repeats", async (sort, expected) => {
    const seen: string[] = [];
    for (let page = 1; page <= 4; page++) {
      const response = await request(fixture.app.getHttpServer())
        .get("/api/v1/books")
        .query({ genre: key, sort, page, limit: 1 })
        .expect(200);
      const list = bookListResponseSchema.parse(response.body);
      expect(list.pageInfo).toEqual({ page, limit: 1, totalItems: 4, totalPages: 4 });
      seen.push(...list.items.map((b) => letterOf(b.id) ?? "?"));
    }
    expect(seen.join("")).toBe(expected);
  });

  it("keeps filters with an in-memory sort, and a page past the end is empty", async () => {
    const response = await request(fixture.app.getHttpServer())
      .get("/api/v1/books")
      .query({ genre: key, sort: "author", author: `${key}-1`, page: 2 })
      .expect(200);
    const list = bookListResponseSchema.parse(response.body);
    expect(list.items).toEqual([]);
    expect(list.pageInfo.totalItems).toBe(1);
  });
});
