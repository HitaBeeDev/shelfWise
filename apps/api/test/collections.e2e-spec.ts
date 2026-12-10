import { setup } from "./collections.fixture.js";

describe("collections and homepage shelves (database) · staff curation", () => {
  const fixture = setup();
  const { api, adminId, input, create, books, tag } = fixture;

  it("admin only", async () => {
    fixture.signedIn = null;
    await api().get("/api/v1/admin/collections").expect(401);
    fixture.signedIn = { id: adminId, role: "CUSTOMER" };
    await api().post("/api/v1/admin/collections").send(input()).expect(403);
  });

  it("★ creates in staff's order; the public sees live ones with active books only", async () => {
    const created = await create();
    expect(created.live).toBe(true);
    expect(created.books.map((b) => [b.book.slug, b.note, b.book.isActive])).toEqual([
      [books[1]!.slug, "Second first.", true],
      [books[0]!.slug, null, true],
      [books[3]!.slug, null, false],
    ]);
    expect(fixture.invalidate.mock.calls).toEqual([[["collections"]]]);

    fixture.signedIn = null;
    const page = await api().get(`/api/v1/collections/picks-${tag}`).expect(200);
    expect(
      (page.body as { books: { book: { slug: string } }[] }).books.map((b) => b.book.slug),
    ).toEqual([books[1]!.slug, books[0]!.slug]);
    const list = await api().get("/api/v1/collections").expect(200);
    expect((list.body as { items: { slug: string }[] }).items.map((c) => c.slug)).toContain(
      `picks-${tag}`,
    );
  });

  it("replaces fields and books on update; deletes", async () => {
    const { id } = await create({ slug: `edit-${tag}` });
    const updated = await api()
      .patch(`/api/v1/admin/collections/${id}`)
      .send(
        input({
          slug: `edit-${tag}`,
          title: "Renamed",
          books: [{ productId: books[2]!.id, note: "" }],
        }),
      )
      .expect(200);
    expect(updated.body).toMatchObject({ title: "Renamed", slug: `edit-${tag}` });
    expect((updated.body as { books: unknown[] }).books).toHaveLength(1);

    const list = await api().get("/api/v1/admin/collections").expect(200);
    const row = (list.body as { items: { id: string; bookCount: number }[] }).items.find(
      (c) => c.id === id,
    );
    expect(row?.bookCount).toBe(1);

    await api().delete(`/api/v1/admin/collections/${id}`).expect(204);
    await api().delete(`/api/v1/admin/collections/${id}`).expect(404);
    expect(await fixture.prisma.product.count({ where: { id: books[2]!.id } })).toBe(1);
  });
});
