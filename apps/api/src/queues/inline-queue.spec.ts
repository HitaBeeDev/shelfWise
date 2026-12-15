import { UnrecoverableError } from "bullmq";

import { backgroundIdle } from "../common/background.js";
import { InlineQueue, registerInlineProcessor } from "./inline-queue.js";
import { QUEUE_DEFAULTS } from "./queues.js";

describe("InlineQueue (JOBS_INLINE)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const settle = async () => {
    const idle = backgroundIdle();
    await vi.runAllTimersAsync();
    await idle;
  };

  it("runs a job through the registered processor, after the add returns", async () => {
    const run = vi.fn().mockResolvedValue("ok");
    registerInlineProcessor("payments", run);
    const queue = new InlineQueue("payments", QUEUE_DEFAULTS.payments);
    await queue.add("capture-payment", { orderId: "o-1" }, { jobId: "capture-o-1" });
    await settle();
    expect(run).toHaveBeenCalledWith({ name: "capture-payment", data: { orderId: "o-1" } });
  });

  it("retries a failure a few times, but never an unrecoverable one", async () => {
    const flaky = vi.fn().mockRejectedValueOnce(new Error("blip")).mockResolvedValue("ok");
    registerInlineProcessor("email", flaky);
    await new InlineQueue("email", QUEUE_DEFAULTS.email).add("order", {});
    await settle();
    expect(flaky).toHaveBeenCalledTimes(2);

    const broken = vi.fn().mockRejectedValue(new UnrecoverableError("unknown job"));
    registerInlineProcessor("email", broken);
    await new InlineQueue("email", QUEUE_DEFAULTS.email).add("order", {});
    await settle();
    expect(broken).toHaveBeenCalledTimes(1);
  });

  it("doesn't start a jobId that is already running, and skips long delays", async () => {
    const run = vi.fn().mockResolvedValue("ok");
    registerInlineProcessor("embeddings", run);
    const queue = new InlineQueue("embeddings", QUEUE_DEFAULTS.embeddings);
    await queue.addBulk([
      { name: "embed", data: {}, opts: { jobId: "embed-a" } },
      { name: "embed", data: {}, opts: { jobId: "embed-a" } },
    ]);
    await queue.add("later", {}, { delay: 3 * 24 * 3600_000 });
    await settle();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("passes addWhenReachable's check", async () => {
    const queue = new InlineQueue("inventory", QUEUE_DEFAULTS.inventory);
    await expect(queue.getBackend().client).resolves.toEqual({ status: "ready" });
  });
});
