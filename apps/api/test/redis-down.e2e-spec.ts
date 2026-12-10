import { randomUUID } from "node:crypto";

import { API_PREFIX } from "@shelfwise/shared";

import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";
import { PRODUCER_TIMEOUT_MS, QueueUnavailableError } from "../src/queues/queues.js";

/** Per request, generous for a loaded CI machine; Redis waits made it 3 s and more. */
const MAX_MS = 1_500;

import { setup } from "./redis-down.fixture.js";

describe("Redis down (database only) · readiness and availability", () => {
  const fixture = setup();
  const { customer, timed, bookId, api, warnings } = fixture;

  it.each(customer)(
    "★ %s answers from the database, quickly, with no Redis error",
    async (_, send) => {
      const [res, ms] = await timed(() => send());
      expect(res.status).toBe(200);
      // Before: each Redis command waited for a reconnect attempt, 3–29 s a request.
      expect(ms).toBeLessThan(MAX_MS);
      expect(JSON.stringify(res.body)).not.toMatch(/redis|ECONNREFUSED|unavailable/i);
      // The rate limiter lets it through, counting nothing, instead of failing it.
      expect(res.headers["x-ratelimit-remaining"]).toBe(res.headers["x-ratelimit-limit"]);
    },
  );

  it("★ queueing a job gives up within the producer timeout instead of hanging", async () => {
    const [, ms] = await timed(() => fixture.app.get(InventoryQueue).enqueueStockCheck([bookId]));
    expect(ms).toBeLessThan(PRODUCER_TIMEOUT_MS + 1_000);

    const [error, captureMs] = await timed(() =>
      fixture.app
        .get(PaymentsQueue)
        .enqueueCapture(randomUUID())
        .then(
          () => null,
          (e: unknown) => e,
        ),
    );
    expect(error).toBeInstanceOf(QueueUnavailableError);
    expect(captureMs).toBeLessThan(PRODUCER_TIMEOUT_MS + 1_000);
  });

  it("logs the outage, and readiness reports Redis down", async () => {
    const ready = await api().get(`${API_PREFIX}/health/ready`);
    expect(ready.status).toBe(503);
    expect(JSON.stringify(ready.body)).toContain("redis");

    const logged = warnings.join("\n");
    expect(logged).toMatch(/Unreachable, retrying in the background/);
    expect(logged).toMatch(/not rate limiting/);
    expect(logged).toMatch(/Stock check not queued/);
  });
});
