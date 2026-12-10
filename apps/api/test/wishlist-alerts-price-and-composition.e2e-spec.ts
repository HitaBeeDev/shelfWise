import { WishlistAlertEmails } from "../src/modules/inventory/wishlist-alerts/wishlist-alert-emails.service.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { setup } from "./wishlist-alerts.fixture.js";

describe("wishlist alerts (database, Redis) · price and composition", () => {
  const fixture = setup();
  const { setStock, paperback, notify, entry, userId, tag } = fixture;

  it("★ a list-price change is one email with the old and new price", async () => {
    await setStock(paperback, 2);
    await notify(true); // baseline: in stock at 10 €
    expect(await fixture.alerts.check([paperback])).toBe(0);
    const spy = vi.spyOn(fixture.app.get(EmailQueue), "enqueueWishlistAlerts");
    await fixture.prisma.product.update({ where: { id: paperback }, data: { priceCents: 1200 } });
    expect(await fixture.alerts.check([paperback])).toBe(1);
    expect(spy).toHaveBeenCalledWith([
      expect.objectContaining({ wishlistAlert: "price", fromCents: 1000, toCents: 1200 }),
    ]);
    expect(await fixture.alerts.check([paperback])).toBe(0);
    expect((await entry()).lastPriceCents).toBe(1200);
    spy.mockRestore();
  });

  it("composes at send time: nothing once emails are off, or if sold out again", async () => {
    await notify(true);
    await setStock(paperback, 2);
    const job = {
      wishlistAlert: "restock" as const,
      userId,
      wishlistId: fixture.listId,
      productId: paperback,
    };
    const message = await fixture.app.get(WishlistAlertEmails).alertEmail(job);
    expect(message?.subject).toBe(`Back in stock: Alert ${tag} 0`);
    await setStock(paperback, 0);
    expect(await fixture.app.get(WishlistAlertEmails).alertEmail(job)).toBeNull();
    expect((await entry()).awaitingRestock).toBe(true); // waits for the next restock
    await setStock(paperback, 2);
    await notify(false);
    expect(await fixture.app.get(WishlistAlertEmails).alertEmail(job)).toBeNull();
  });
});
