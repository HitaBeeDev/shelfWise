import { sharedWishlistSchema, wishlistListSchema } from "@shelfwise/shared";

import { setup } from "./wishlist.fixture.js";

describe("wishlist (database) · sharing", () => {
  const fixture = setup();
  const { create, api, itemsPath, paperback, withdrawn, reader } = fixture;

  it("★ shares by link: first name only, a new link each time, dead once stopped", async () => {
    const list = await create("Birthday");
    await api().post(itemsPath(list.id)).send({ productId: paperback, note: "Any edition" });
    await api().post(itemsPath(list.id)).send({ productId: withdrawn }).expect(404);
    const share = async (shared: boolean) =>
      wishlistListSchema.parse(
        (await api().patch(`/api/v1/account/wishlists/${list.id}`).send({ shared }).expect(200))
          .body,
      ).shareToken;
    const token = (await share(true))!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);

    fixture.signedIn = null; // anyone with the link
    const seen = sharedWishlistSchema.parse(
      (await api().get(`/api/v1/wishlists/shared/${token}`).expect(200)).body,
    );
    expect(seen).toEqual({
      name: "Birthday",
      owner: "Wanda",
      items: [
        expect.objectContaining({
          note: "Any edition",
          book: expect.objectContaining({ id: paperback }) as unknown,
        }),
      ],
    });

    fixture.signedIn = reader;
    const second = await share(true);
    expect(second).not.toBe(token);
    await api().get(`/api/v1/wishlists/shared/${token}`).expect(404);
    expect(await share(false)).toBeNull();
    await api().get(`/api/v1/wishlists/shared/${second}`).expect(404);
    await api().get("/api/v1/wishlists/shared/not-a-token").expect(404);
  });
});
