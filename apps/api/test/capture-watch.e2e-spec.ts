import { CAPTURE_FLAG_AFTER_MS } from "../src/modules/payments/capture-watch.service.js";
import { EMAIL_JOBS } from "../src/queues/email-job.js";
import {
  CAPTURE_RETRY,
  FLAG_STUCK_CAPTURES_EVERY,
  FLAG_STUCK_CAPTURES_JOB,
  PAYMENTS_SCHEDULES,
} from "../src/queues/payments.queue.js";

const HOUR = 60 * 60 * 1000;

import { setup } from "./capture-watch.fixture.js";

describe("capture watch (database) · stalled captures", () => {
  const fixture = setup();
  const { orderWith, alertsFor, flaggedAt } = fixture;

  it("★ alerts the admin about an order AUTHORIZED for over 24 h, and changes nothing else", async () => {
    const id = await orderWith("AUTHORIZED", 25);
    await fixture.watch.flagStuck();
    expect(alertsFor(id)).toEqual([[EMAIL_JOBS.adminCaptureStuck, id]]);
    expect(await flaggedAt(id)).toBeInstanceOf(Date);
    // The payment is the admin's call: still AUTHORIZED, still capturable.
    expect((await fixture.prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe(
      "AUTHORIZED",
    );
  });

  it("alerts once per order, however often it runs", async () => {
    const id = await orderWith("AUTHORIZED", 30);
    await fixture.watch.flagStuck();
    await fixture.watch.flagStuck();
    expect(alertsFor(id)).toHaveLength(1);
  });

  it("leaves orders still within the capture retries, and orders not AUTHORIZED, alone", async () => {
    const fresh = await orderWith("AUTHORIZED", 3); // capture job may still be retrying
    const others = await Promise.all(
      (["PENDING", "PAID", "CANCELLED"] as const).map((s) => orderWith(s, 72)),
    );
    await fixture.watch.flagStuck();
    expect(alertsFor(fresh, ...others)).toEqual([]);
    expect(await flaggedAt(fresh)).toBeNull();
  });

  it("doesn't mark an order flagged when the alert couldn't be queued; the next run does", async () => {
    const id = await orderWith("AUTHORIZED", 26);
    fixture.redisDown = true;
    const first = await fixture.watch.flagStuck();
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(await flaggedAt(id)).toBeNull();

    fixture.redisDown = false;
    await fixture.watch.flagStuck();
    expect(alertsFor(id)).toEqual([[EMAIL_JOBS.adminCaptureStuck, id]]);
    expect(await flaggedAt(id)).toBeInstanceOf(Date);
  });

  it("runs hourly as a payments job, after the capture retries and days before the authorisation lapses", async () => {
    const id = await orderWith("AUTHORIZED", 25);
    await fixture.jobs.run({ name: FLAG_STUCK_CAPTURES_JOB, data: {} });
    expect(alertsFor(id)).toHaveLength(1);

    expect(FLAG_STUCK_CAPTURES_EVERY).toBe("5 * * * *");
    expect(PAYMENTS_SCHEDULES).toHaveProperty(FLAG_STUCK_CAPTURES_JOB, FLAG_STUCK_CAPTURES_EVERY);
    // Retries between attempts: 30 s doubling, 7 waits ≈ 64 min, well inside 24 h …
    const retrying = (2 ** (CAPTURE_RETRY.attempts - 1) - 1) * CAPTURE_RETRY.backoff.delay;
    expect(retrying).toBeLessThan(CAPTURE_FLAG_AFTER_MS);
    // … and the alert (at most 24 h + 1 h) leaves the admin ~6 days of the ~7.
    expect(CAPTURE_FLAG_AFTER_MS + HOUR).toBeLessThanOrEqual(25 * HOUR);
  });
});
