import { EmailQueue } from "../src/queues/email.queue.js";
import { setup } from "./back-in-stock.fixture.js";

describe("back in stock (database, Redis, Mailpit) · notification claims", () => {
  const fixture = setup();
  const { bookWith, subscribeAll, subscribers, users, setStock } = fixture;

  it("★ notifies everyone once when the book is back, and nobody while it's sold out", async () => {
    const { id } = await bookWith(0);
    await subscribeAll(id);
    expect(await fixture.service.notify([id])).toBe(0); // still sold out
    expect(await subscribers(id)).toBe(users.length);

    await setStock(id, 2);
    expect(await fixture.service.notify([id])).toBe(users.length);
    expect(await subscribers(id)).toBe(0); // one-off: the subscriptions end
    expect(await fixture.service.notify([id])).toBe(0);
  });

  it("★ splits the list between concurrent checks instead of doubling it", async () => {
    const { id } = await bookWith(5);
    await subscribeAll(id);
    const counts = await Promise.all(Array.from({ length: 6 }, () => fixture.service.notify([id])));
    expect(counts.reduce((a, b) => a + b, 0)).toBe(users.length);
  });

  it("keeps the subscriptions when the emails can't be queued", async () => {
    const { id } = await bookWith(1);
    await subscribeAll(id);
    const spy = vi
      .spyOn(fixture.app.get(EmailQueue), "enqueueBackInStock")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(fixture.service.notify([id])).rejects.toThrow("Redis unreachable");
    expect(await subscribers(id)).toBe(users.length);
    spy.mockRestore();
  });

  it("the hourly sweep catches a restock whose check was never queued", async () => {
    const { id } = await bookWith(4); // restocked "silently"
    await subscribeAll(id, [users[2]!]);
    expect(await fixture.service.sweep()).toBeGreaterThanOrEqual(1);
    expect(await subscribers(id)).toBe(0);
  });
});
