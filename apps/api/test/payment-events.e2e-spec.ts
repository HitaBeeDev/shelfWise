import { setup } from "./payment-events.fixture.js";

describe("PaymentEventsService.processOnce (database) · event transactions", () => {
  const fixture = setup();
  const { event, writeRow, recorded, rows } = fixture;

  it("records the event and its work together, then runs the after-commit step", async () => {
    const e = event();
    const after = vi.fn().mockResolvedValue(undefined);
    const result = await fixture.events.processOnce(e, async (tx, ev) => {
      await writeRow()(tx, ev);
      return after;
    });
    expect(result).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
    expect(after).toHaveBeenCalledOnce();
  });

  it("does nothing the second time: same id → duplicate, work not run", async () => {
    const e = event();
    await fixture.events.processOnce(e, writeRow());
    const work = vi.fn();
    expect(await fixture.events.processOnce(e, work)).toBe("duplicate");
    expect(work).not.toHaveBeenCalled();
    expect(await rows(e)).toBe(1);
  });

  it("★ rolls back the event id with a failed work, so Stripe's retry does it again", async () => {
    const e = event();
    // Crash halfway: the row is written, then the work throws.
    await expect(
      fixture.events.processOnce(e, async (tx, ev) => {
        await writeRow()(tx, ev);
        throw new Error("crash halfway");
      }),
    ).rejects.toThrow("crash halfway");
    expect(await recorded(e)).toBe(0); // not marked processed
    expect(await rows(e)).toBe(0); // and the half-done work is gone
    // Stripe retries: this time the work succeeds, once.
    expect(await fixture.events.processOnce(e, writeRow())).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
  });

  it("keeps the committed work when only the after-commit step fails (logged)", async () => {
    const e = event();
    const result = await fixture.events.processOnce(e, async (tx, ev) => {
      await writeRow()(tx, ev);
      return () => Promise.reject(new Error("queue down"));
    });
    expect(result).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
  });

  it("acknowledges event types it has no handler for, without recording them", async () => {
    const e = event("customer.created");
    expect(await fixture.events.handle(e)).toBe("ignored");
    expect(await recorded(e)).toBe(0);
  });
});
