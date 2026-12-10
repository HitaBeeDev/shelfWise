import { EmailQueue } from "../src/queues/email.queue.js";
import { setup } from "./low-stock.fixture.js";

describe("low-stock alerts (database, Redis, Mailpit) · alert claims", () => {
  const fixture = setup();
  const { bookWith, setStock, alertedAt, published, tag } = fixture;

  it("★ alerts when stock falls to the threshold, once for the whole crossing", async () => {
    const id = await bookWith(6);
    expect(await fixture.lowStock.check([id])).toEqual([]); // 6 > 5: nothing yet

    await setStock(id, 5); // a sale took it to the threshold
    const [alert] = await fixture.lowStock.check([id]);
    expect(alert).toMatchObject({ id, stock: 5, threshold: 5 });
    expect(await alertedAt(id)).toBeInstanceOf(Date);
    expect(published).toEqual([{ title: expect.stringContaining(tag) as string, stock: 5 }]);

    await setStock(id, 2); // further down: the same crossing
    expect(await fixture.lowStock.check([id])).toEqual([]);
    expect(await fixture.lowStock.check([id])).toEqual([]);
  });

  it("★ alerts once even when many checks run at the same moment", async () => {
    const id = await bookWith(1);
    const results = await Promise.all(
      Array.from({ length: 8 }, () => fixture.lowStock.check([id])),
    );
    expect(results.flat()).toHaveLength(1);
  });

  it("re-arms when stock goes back above the threshold, and alerts on the next crossing", async () => {
    const id = await bookWith(3);
    expect(await fixture.lowStock.check([id])).toHaveLength(1);
    await setStock(id, 12); // restocked
    expect(await fixture.lowStock.check([id])).toEqual([]);
    expect(await alertedAt(id)).toBeNull();
    await setStock(id, 4); // sold down again
    expect(await fixture.lowStock.check([id])).toHaveLength(1);
  });

  it("never alerts for a deactivated book", async () => {
    const id = await bookWith(0, 5, false);
    expect(await fixture.lowStock.check([id])).toEqual([]);
    expect(await alertedAt(id)).toBeNull();
  });

  it("★ keeps the alert armed when the email can't be queued, and alerts on the retry", async () => {
    const id = await bookWith(2);
    const queue = fixture.app.get(EmailQueue);
    const spy = vi
      .spyOn(queue, "enqueueForProduct")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(fixture.lowStock.check([id])).rejects.toThrow("Redis unreachable");
    expect(await alertedAt(id)).toBeNull(); // the claim rolled back
    expect(await fixture.lowStock.check([id])).toHaveLength(1);
    spy.mockRestore();
  });
});
