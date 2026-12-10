import { EmailQueue } from "../src/queues/email.queue.js";
import { setup } from "./wishlist-alerts.fixture.js";

describe("wishlist alerts (database, Redis) · restock notifications", () => {
  const fixture = setup();
  const { notify, setStock, paperback, entry, api, hardcover } = fixture;

  it("sends nothing while the list's emails are off", async () => {
    expect((await notify(false)).body).toMatchObject({ notify: false });
    await setStock(paperback, 3);
    expect(await fixture.alerts.check([paperback])).toBe(0);
  });

  it("★ one email per restock: sold out, back (1), again (0), sold out, back (1)", async () => {
    expect((await notify(true)).body).toMatchObject({ notify: true });
    expect(await entry()).toEqual({ awaitingRestock: true, lastPriceCents: 1000 });
    expect(await fixture.alerts.check([paperback])).toBe(0); // still sold out

    await setStock(paperback, 3);
    expect(await fixture.alerts.check([paperback])).toBe(1);
    expect(await fixture.alerts.check([paperback])).toBe(0);
    expect((await entry()).awaitingRestock).toBe(false);

    await setStock(paperback, 0);
    expect(await fixture.alerts.check([paperback])).toBe(0);
    expect((await entry()).awaitingRestock).toBe(true);
    await setStock(paperback, 1);
    expect(await fixture.alerts.check([paperback])).toBe(1);
  });

  it("★ concurrent checks claim a restock once", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const counts = await Promise.all(
      Array.from({ length: 5 }, () => fixture.alerts.check([paperback])),
    );
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it("an any-format entry is back when any format of the title is", async () => {
    await api()
      .post("/api/v1/account/wishlist")
      .send({ productId: hardcover, anyFormat: true })
      .expect(204);
    await notify(true);
    const [only] = await fixture.prisma.wishlistItem.findMany({
      where: { wishlistId: fixture.listId },
      select: { productId: true, awaitingRestock: true },
    });
    // Folded into one: the any-format entry (saved on the hardcover) stays.
    expect(only).toEqual({ productId: hardcover, awaitingRestock: true });
    // The paperback's check finds the any-format entry saved on the hardcover.
    await setStock(paperback, 1);
    expect(await fixture.alerts.check([paperback])).toBe(1);
  });

  it("keeps the restock for later when the email can't be queued", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const spy = vi
      .spyOn(fixture.app.get(EmailQueue), "enqueueWishlistAlerts")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(fixture.alerts.check([paperback])).rejects.toThrow("Redis unreachable");
    expect((await entry()).awaitingRestock).toBe(true);
    spy.mockRestore();
    expect(await fixture.alerts.sweep()).toBeGreaterThanOrEqual(1); // the hourly backstop
    expect((await entry()).awaitingRestock).toBe(false);
  });
});
