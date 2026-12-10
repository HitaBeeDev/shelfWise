import { randomUUID } from "node:crypto";

import { inventoryRowSchema } from "@shelfwise/shared";

import { setup } from "./admin-tools.fixture.js";

describe("admin tools (database) · inventory", () => {
  const fixture = setup();
  const { api, book, checks, invalidated, tag } = fixture;

  it("★ admins only", async () => {
    fixture.role = "CUSTOMER";
    await api()
      .patch(`/api/v1/admin/inventory/${book}`)
      .send({ mode: "add", quantity: 1 })
      .expect(403);
    await api().get("/api/v1/admin/search-insights").expect(403);
    await api().get("/api/v1/admin/authors?q=x").expect(403);
    await api().get("/api/v1/admin/isbn/9780140185850").expect(403);
  });

  describe("PATCH /admin/inventory/:productId", () => {
    const patch = (body: object, id: string = book) =>
      api().patch(`/api/v1/admin/inventory/${id}`).send(body);

    it("★ restocks, corrects and sets the threshold; then refreshes pages and checks stock", async () => {
      const added = inventoryRowSchema.parse(
        (await patch({ mode: "add", quantity: 5 }).expect(200)).body,
      );
      expect(added).toMatchObject({ id: book, stock: 5, lowStockThreshold: 3, reserved: 0 });
      // Back in stock: the check sends the back-in-stock emails; the book's pages refresh.
      expect(checks).toEqual([[book]]);
      expect(invalidated[0]).toContain(`book:admin-tools-${tag}`);

      expect((await patch({ mode: "set", stock: 2 }).expect(200)).body).toMatchObject({ stock: 2 });
      expect(
        (await patch({ mode: "threshold", lowStockThreshold: 1 }).expect(200)).body,
      ).toMatchObject({
        stock: 2,
        lowStockThreshold: 1,
      });
      expect(checks).toHaveLength(3);
    });

    it("★ adds atomically: concurrent restocks all count", async () => {
      await patch({ mode: "set", stock: 0 }).expect(200);
      await Promise.all(
        Array.from({ length: 10 }, () => patch({ mode: "add", quantity: 1 }).expect(200)),
      );
      expect((await fixture.prisma.product.findUniqueOrThrow({ where: { id: book } })).stock).toBe(
        10,
      );
    });

    it("rejects a bad body (400) and an unknown book (404)", async () => {
      await patch({ mode: "add", quantity: 0 }).expect(400);
      await patch({ mode: "set", stock: -1 }).expect(400);
      await patch({ mode: "explode" }).expect(400);
      await patch({ mode: "add", quantity: 1 }, randomUUID()).expect(404);
      await patch({ mode: "add", quantity: 1 }, "not-an-id").expect(404);
      expect(checks).toEqual([]);
    });
  });
});
