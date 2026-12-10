import { randomUUID } from "node:crypto";

import { UnrecoverableError } from "bullmq";

import { CaptureImpossibleError } from "../src/modules/payments/payment-gateway.js";
import { CAPTURE_RETRY, captureJobId } from "../src/queues/payments.queue.js";
import { setup } from "./payment-capture.fixture.js";

describe("capture job (database) · retry policy", () => {
  const fixture = setup();
  const { orderWith, run } = fixture;

  it("stops retrying when the payment can never be captured", async () => {
    const id = await orderWith("AUTHORIZED");
    fixture.nextError = new CaptureImpossibleError(`pi_${id}`, "canceled");
    await expect(run(id)).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("rethrows anything else, so BullMQ retries with backoff", async () => {
    const id = await orderWith("AUTHORIZED");
    fixture.nextError = new Error("Stripe unreachable");
    const error = await run(id).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(UnrecoverableError);
  });

  it("stops on a job it doesn't know or an order that doesn't exist", async () => {
    await expect(
      fixture.jobs.run({ name: "refund-everything", data: { orderId: "x" } }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
    await expect(run(randomUUID())).rejects.toBeInstanceOf(UnrecoverableError);
  });

  it("retries 8 times, 30 s doubling (about 2 h, far inside the 7-day authorisation), one job per order", () => {
    expect(CAPTURE_RETRY).toEqual({ attempts: 8, backoff: { type: "exponential", delay: 30_000 } });
    const total = Array.from({ length: CAPTURE_RETRY.attempts - 1 }, (_, i) => 30 * 2 ** i).reduce(
      (a, b) => a + b,
    );
    expect(total / 3600).toBeLessThan(2); // seconds of waiting between the 8 attempts
    expect(captureJobId("o-1")).toBe("capture-o-1");
  });
});
