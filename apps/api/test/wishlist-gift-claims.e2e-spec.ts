import { giftClaimsSchema, giftClaimTokenSchema, wishlistListSchema } from "@shelfwise/shared";

import { setup } from "./wishlist.fixture.js";

describe("wishlist (database) · gift claims", () => {
  const fixture = setup();
  const { create, api, itemsPath, paperback, hardcover, withdrawn, other, reader } = fixture;

  it("★ gift lists: buyers see what's bought, the owner never does (CHECKLIST 25.6)", async () => {
    const list = await create("Birthday gifts");
    await api().post(itemsPath(list.id)).send({ productId: paperback });
    await api().post(itemsPath(list.id)).send({ productId: hardcover });
    const token = wishlistListSchema.parse(
      (await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared: true }).expect(200))
        .body,
    ).shareToken!;
    const claimsPath = `/api/v1/wishlists/shared/${token}/claims`;
    const claims = async () =>
      giftClaimsSchema.parse((await api().get(claimsPath).expect(200)).body);

    // A guest with the link marks the paperback; the first mark wins.
    fixture.signedIn = null;
    expect(await claims()).toEqual({ hidden: false, claims: [] });
    const { claimToken } = giftClaimTokenSchema.parse(
      (await api().post(claimsPath).send({ productId: paperback, buyerName: " Tom " }).expect(201))
        .body,
    );
    await api().post(claimsPath).send({ productId: paperback }).expect(409);
    await api().post(claimsPath).send({ productId: withdrawn }).expect(404);
    expect((await claims()).claims).toEqual([
      expect.objectContaining({ productId: paperback, buyerName: "Tom" }),
    ]);

    // Another signed-in reader sees it too.
    fixture.signedIn = other;
    expect((await claims()).claims).toHaveLength(1);

    // The owner: hidden on the shared page, can't claim, and nothing on their own screens.
    fixture.signedIn = reader;
    expect(await claims()).toEqual({ hidden: true, claims: [] });
    await api().post(claimsPath).send({ productId: hardcover }).expect(403);
    const own = await api().get("/api/v1/account/wishlists").expect(200);
    expect(JSON.stringify(own.body)).not.toContain("Tom");

    // Only the buyer's token takes the mark back.
    fixture.signedIn = null;
    await api()
      .post(`${claimsPath}/${paperback}/release`)
      .send({ claimToken: "x".repeat(32) })
      .expect(404);
    await api().post(`${claimsPath}/${paperback}/release`).send({ claimToken }).expect(204);
    expect((await claims()).claims).toEqual([]);

    // Switching to "any format" folds the paperback into the hardcover: the mark comes along.
    await api().post(claimsPath).send({ productId: paperback }).expect(201);
    fixture.signedIn = reader;
    await api()
      .patch(`${itemsPath(list.id)}/${hardcover}`)
      .send({ anyFormat: true })
      .expect(204);
    fixture.signedIn = null;
    expect((await claims()).claims.map((c) => c.productId)).toEqual([hardcover]);

    // A mark goes with its entry; a revoked link stops everything.
    fixture.signedIn = reader;
    await api()
      .delete(`${itemsPath(list.id)}/${hardcover}`)
      .expect(204);
    fixture.signedIn = null;
    expect((await claims()).claims).toEqual([]);
    fixture.signedIn = reader;
    await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared: false }).expect(200);
    fixture.signedIn = null;
    await api().get(claimsPath).expect(404);
  });
});
