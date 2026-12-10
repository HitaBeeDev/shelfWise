import { PENDING_ORDER_TTL_MS } from "../src/modules/payments/order-expiry.service.js";
import {
  EXPIRE_PENDING_ORDERS_EVERY,
  EXPIRE_PENDING_ORDERS_JOB,
} from "../src/queues/payments.queue.js";

const HOUR = 60 * 60 * 1000;

import { setup } from "./order-expiry.fixture.js";

describe("order expiry (database) · authorization race", () => {
  const fixture = setup();
  const { orderWith, status } = fixture;

  it("★ an authorisation arriving during the expiry waits for it, then finds EXPIRED", async () => {
    const id = await orderWith("PENDING", 25);
    // What the authorisation webhook does: move PENDING → AUTHORIZED under the row lock.
    let authorise: Promise<number> | undefined;
    fixture.duringCancel = () => {
      // Prisma queries are lazy: the async wrapper sends it now, while the lock is held.
      authorise ??= (async () =>
        fixture.prisma.$executeRaw`
          UPDATE orders SET status = 'AUTHORIZED' WHERE id = ${id}::uuid AND status = 'PENDING'`)();
    };
    await fixture.expiry.expireAbandoned();
    expect(await authorise).toBe(0); // blocked by the lock, then no longer PENDING
    expect(await status(id)).toBe("EXPIRED");
  });

  it("runs as the repeatable payments job, every 15 minutes, after 24 h", async () => {
    const id = await orderWith("PENDING", 25);
    await fixture.jobs.run({ name: EXPIRE_PENDING_ORDERS_JOB, data: {} });
    expect(await status(id)).toBe("EXPIRED");
    expect(EXPIRE_PENDING_ORDERS_EVERY).toBe("*/15 * * * *");
    expect(PENDING_ORDER_TTL_MS).toBe(24 * HOUR);
  });
});
