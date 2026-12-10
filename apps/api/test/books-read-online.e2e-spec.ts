import { bookDetailSchema } from "@shelfwise/shared";
import request from "supertest";

import { setupBooks } from "./books.fixture.js";

describe("Internet Archive availability", () => {
  const fixture = setupBooks();
  const { key, ids } = fixture;

  it("★ says where to read it free, or null (CHECKLIST 25.1)", async () => {
    const url = "https://archive.org/details/testbook0000test";
    // An edition no earlier test has fetched: the API caches book pages.
    await fixture.prisma.product.update({
      where: { id: ids[2] },
      data: { readOnlineAccess: "borrow", readOnlineUrl: url },
    });
    try {
      const withCopy = await request(fixture.app.getHttpServer())
        .get(`/api/v1/books/${key}-2`)
        .expect(200);
      expect(bookDetailSchema.parse(withCopy.body).readOnline).toEqual({ access: "borrow", url });
      const without = await request(fixture.app.getHttpServer())
        .get(`/api/v1/books/${key}-1`)
        .expect(200);
      expect(bookDetailSchema.parse(without.body).readOnline).toBeNull();
      // The database refuses a link that isn't an Internet Archive page, or half a value.
      await expect(
        fixture.prisma.product.update({
          where: { id: ids[1] },
          data: { readOnlineAccess: "full", readOnlineUrl: "http://evil.example/x" },
        }),
      ).rejects.toThrow();
      await expect(
        fixture.prisma.product.update({
          where: { id: ids[1] },
          data: { readOnlineAccess: "full" },
        }),
      ).rejects.toThrow();
    } finally {
      await fixture.prisma.product.update({
        where: { id: ids[2] },
        data: { readOnlineAccess: null, readOnlineUrl: null },
      });
    }
  });
});
