import { SIGN_IN } from "../src/common/request-user.js";
import { setup } from "./back-in-stock.fixture.js";

describe("back in stock (database, Redis, Mailpit) · subscriptions", () => {
  const fixture = setup();
  const { bookWith, api, users, subscribers, tag } = fixture;

  it("needs a signed-in customer", async () => {
    const { slug } = await bookWith(0);
    const res = await api().post(`/api/v1/books/${slug}/notify-me`).expect(401);
    // The route needs a user (contract): ContractAuthGuard answers before the service.
    expect((res.body as { message: string }).message).toBe(SIGN_IN);
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(401);
    await api().get(`/api/v1/books/${slug}/notify-me`).expect(401);
  });

  it("subscribes to a sold-out book once, however often asked, and cancels", async () => {
    const { id, slug } = await bookWith(0);
    fixture.signedInUser = users[0]!;
    const status = async () =>
      (await api().get(`/api/v1/books/${slug}/notify-me`).expect(200)).body as unknown;
    expect(await status()).toEqual({ subscribed: false });
    await api().post(`/api/v1/books/${slug}/notify-me`).expect(204);
    await api().post(`/api/v1/books/${slug}/notify-me`).expect(204);
    expect(await subscribers(id)).toBe(1);
    expect(await status()).toEqual({ subscribed: true });
    // Only the asker's own request counts.
    fixture.signedInUser = users[1]!;
    expect(await status()).toEqual({ subscribed: false });
    fixture.signedInUser = users[0]!;
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(204);
    await api().delete(`/api/v1/books/${slug}/notify-me`).expect(204);
    expect(await subscribers(id)).toBe(0);
    expect(await status()).toEqual({ subscribed: false });
  });

  it("refuses a book that is in stock (409) or doesn't exist / was withdrawn (404)", async () => {
    fixture.signedInUser = users[0]!;
    const inStock = await bookWith(3);
    const res = await api().post(`/api/v1/books/${inStock.slug}/notify-me`).expect(409);
    expect((res.body as { message: string }).message).toBe(
      "This book is in stock: you can order it now.",
    );
    const outOfPrint = await bookWith(0);
    await fixture.prisma.product.update({
      where: { id: outOfPrint.id },
      data: { outOfPrint: true },
    });
    const oop = await api().post(`/api/v1/books/${outOfPrint.slug}/notify-me`).expect(409);
    expect((oop.body as { message: string }).message).toBe(
      "This edition is out of print: it won't be back.",
    );
    expect(await subscribers(outOfPrint.id)).toBe(0);
    const withdrawn = await bookWith(0, false);
    await api().post(`/api/v1/books/${withdrawn.slug}/notify-me`).expect(404);
    await api().post(`/api/v1/books/no-such-book-${tag}/notify-me`).expect(404);
  });
});
