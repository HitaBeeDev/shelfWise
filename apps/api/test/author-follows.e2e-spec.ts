import { followedAuthorsSchema } from "@shelfwise/shared";

import { setup } from "./author-follows.fixture.js";

describe("author follows (database, Redis, Mailpit) · subscriptions", () => {
  const fixture = setup();
  const { api, author, users, newBook, tag } = fixture;

  it("needs a signed-in reader", async () => {
    await api().get(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(401);
    await api().get("/api/v1/account/following").expect(401);
  });

  it("follows once however often asked, lists it, and unfollows", async () => {
    fixture.signedInUser = users[0]!;
    await newBook(0, [{ authorId: author.id, role: "AUTHOR" }]); // sold out still counts
    const status = async () =>
      (await api().get(`/api/v1/authors/${author.slug}/follow`).expect(200)).body as unknown;
    expect(await status()).toEqual({ following: false });
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(204);
    await api().post(`/api/v1/authors/${author.slug}/follow`).expect(204);
    expect(await status()).toEqual({ following: true });
    const list = followedAuthorsSchema.parse(
      (await api().get("/api/v1/account/following").expect(200)).body,
    );
    expect(list.items).toEqual([
      {
        followedAt: expect.any(String) as unknown,
        author: { slug: author.slug, name: author.name, photo: null },
        bookCount: 1,
      },
    ]);
    // Only the reader's own follows count.
    fixture.signedInUser = users[1]!;
    expect(await status()).toEqual({ following: false });
    fixture.signedInUser = users[0]!;
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(204);
    await api().delete(`/api/v1/authors/${author.slug}/follow`).expect(204);
    expect(await status()).toEqual({ following: false });
    await api().post(`/api/v1/authors/no-such-author-${tag}/follow`).expect(404);
  });
});
