import type { EventWork } from "../src/modules/payments/payment-event-work.js";
import { setup } from "./payment-events.fixture.js";

describe("PaymentEventsService.processOnce (database) · concurrent delivery", () => {
  const fixture = setup();
  const { event, writeRow, rows } = fixture;

  it("runs the work exactly once when the same event arrives twice at the same moment", async () => {
    const e = event();
    let runs = 0;
    const slowWork: EventWork = async (tx, ev) => {
      runs += 1;
      await tx.$executeRaw`SELECT pg_sleep(0.3)`; // hold the transaction open
      await writeRow(`-${runs}`)(tx, ev);
    };
    const results = await Promise.all([
      fixture.events.processOnce(e, slowWork),
      fixture.events.processOnce(e, slowWork),
    ]);
    expect(results.sort()).toEqual(["duplicate", "processed"]);
    expect(await rows(e)).toBe(1);
  });

  it("lets the second delivery do the work when the first one rolled back", async () => {
    const e = event();
    const failing: EventWork = async (tx) => {
      await tx.$executeRaw`SELECT pg_sleep(0.3)`;
      throw new Error("first attempt fails");
    };
    const [first, second] = await Promise.allSettled([
      fixture.events.processOnce(e, failing),
      (async () => {
        await new Promise((r) => setTimeout(r, 50)); // arrives while the first is running
        return fixture.events.processOnce(e, writeRow());
      })(),
    ]);
    expect(first.status).toBe("rejected");
    expect(second).toEqual({ status: "fulfilled", value: "processed" });
    expect(await rows(e)).toBe(1);
  });
});
