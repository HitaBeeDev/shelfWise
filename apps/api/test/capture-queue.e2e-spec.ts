import { CaptureRequeueService } from "../src/modules/payments/capture-requeue.service.js";
import { captureJobId, PaymentsQueue } from "../src/queues/payments.queue.js";
import { setup } from "./capture-queue.fixture.js";

describe("capture job via the queue (Redis) · worker retries", () => {
  const fixture = setup();
  const { authorisedOrder, until, captured, failNext } = fixture;

  it("★ captures an order queued by the webhook, once even when queued twice", async () => {
    const id = await authorisedOrder();
    const queue = fixture.app.get(PaymentsQueue);
    await queue.enqueueCapture(id);
    await queue.enqueueCapture(id); // a redelivered webhook: same job id, ignored
    await until(() => captured.includes(id));
    await new Promise((r) => setTimeout(r, 300));
    expect(captured.filter((c) => c === id)).toEqual([id]);
  });

  it("★ retries after a transient Stripe failure, with backoff", async () => {
    const id = await authorisedOrder();
    failNext.add(id);
    await fixture.app.get(PaymentsQueue).enqueueCapture(id);

    // The first attempt failed: the job waits for its backoff (30 s, CAPTURE_RETRY).
    const job = async () => fixture.raw.getJob(captureJobId(id));
    await until(async () => (await job())?.attemptsMade === 1);
    expect(await (await job())!.getState()).toBe("delayed");
    expect(captured).not.toContain(id);

    await (await job())!.promote(); // skip the wait
    await until(() => captured.includes(id));
    expect(captured).toContain(id);
    expect(await (await job())!.getState()).toBe("completed");
  });

  it("★ captures an order whose job never reached Redis, on the next sweep", async () => {
    const lost = await authorisedOrder(10);
    const fresh = await authorisedOrder(1); // the webhook may be queueing it right now
    await fixture.app.get(CaptureRequeueService).requeueMissing();
    await until(() => captured.includes(lost));
    expect(captured.filter((c) => c === lost)).toEqual([lost]);
    expect(await fixture.raw.getJob(captureJobId(fresh))).toBeUndefined();
  });

  it("leaves a capture that is already waiting for its retry alone", async () => {
    const id = await authorisedOrder(10);
    failNext.add(id);
    await fixture.app.get(PaymentsQueue).enqueueCapture(id);
    const job = async () => fixture.raw.getJob(captureJobId(id));
    await until(async () => (await job())?.attemptsMade === 1);

    await fixture.app.get(CaptureRequeueService).requeueMissing();
    expect(await (await job())!.getState()).toBe("delayed");
    expect((await job())!.attemptsMade).toBe(1);
    expect(captured).not.toContain(id);
  });

  it("gives up at the first order while Redis is down, for the next run to retry", async () => {
    await authorisedOrder(10);
    await authorisedOrder(10);
    const enqueue = vi
      .spyOn(fixture.app.get(PaymentsQueue), "enqueueCapture")
      .mockRejectedValue(new Error("ECONNREFUSED"));
    const run = await fixture.app.get(CaptureRequeueService).requeueMissing();
    expect(run.checked).toBe(0);
    expect(run.failed).toBeGreaterThanOrEqual(2);
    expect(enqueue).toHaveBeenCalledTimes(1);
    enqueue.mockRestore();
  });
});
