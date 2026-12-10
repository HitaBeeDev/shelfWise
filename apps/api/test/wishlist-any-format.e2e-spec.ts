import { setup } from "./wishlist.fixture.js";

describe("wishlist (database) · any format", () => {
  const fixture = setup();
  const { heart, paperback, api, hardcover, main, german, itemsPath } = fixture;

  it("★ saves the title in any format: one entry, the best format now, same language only", async () => {
    await heart(paperback);
    // Saving the hardcover as "any format" folds the paperback entry into it.
    await api()
      .post("/api/v1/account/wishlist")
      .send({ productId: hardcover, anyFormat: true })
      .expect(204);
    const first = (await main()).items;
    expect(first).toHaveLength(1);
    let entry = first[0];
    expect(entry).toMatchObject({ productId: hardcover, anyFormat: true });
    // Shown and bought as the cheapest format in stock: the paperback (10 € vs 20 €).
    expect(entry!.book.id).toBe(paperback);
    expect(entry!.formats.map((f) => f.id)).toEqual([paperback, hardcover]);

    // The paperback is covered now: saving it again adds nothing. The German edition is
    // another language, so it's its own entry.
    await heart(paperback);
    await heart(german);
    expect((await main()).items.map((i) => i.productId)).toEqual([german, hardcover]);

    // Sold out: the next best format takes over.
    await fixture.prisma.product.update({ where: { id: paperback }, data: { stock: 0 } });
    try {
      entry = (await main()).items.find((i) => i.productId === hardcover);
      expect(entry!.book.id).toBe(hardcover);
    } finally {
      await fixture.prisma.product.update({ where: { id: paperback }, data: { stock: 2 } });
    }

    // Back to "this edition": the saved hardcover again.
    const mainId = (await main()).id;
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ anyFormat: false })
      .expect(204);
    entry = (await main()).items.find((i) => i.productId === hardcover);
    expect(entry).toMatchObject({ anyFormat: false, formats: [] });
    expect(entry!.book.id).toBe(hardcover);

    // The heart on the paperback removes an any-format entry of its title, not the German one.
    await api()
      .patch(`${itemsPath(mainId)}/${hardcover}`)
      .send({ anyFormat: true })
      .expect(204);
    await api().delete(`/api/v1/account/wishlist/${paperback}`).expect(204);
    expect((await main()).items.map((i) => i.productId)).toEqual([german]);
  });
});
