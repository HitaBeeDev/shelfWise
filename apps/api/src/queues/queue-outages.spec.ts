import { addWhenReachable, PRODUCER_TIMEOUT_MS, QueueUnavailableError } from "./queues.js";
import { sourceFiles as files } from "./source-policy.fixture.js";

describe("producers when Redis is down (CHECKLIST 16)", () => {
  const queueWith = (client: Promise<{ status: string }>) => ({
    name: "email",
    getBackend: () => ({ client }) as never,
  });

  it("★ every producer call goes through addWhenReachable", () => {
    for (const { file, code } of files) {
      for (const m of code.matchAll(/\.bull\.(add|addBulk)\(/g)) {
        const before = code.slice(Math.max(0, m.index - 60), m.index);
        expect(before, `${file}: bare this.bull.${m[1]}()`).toMatch(
          /addWhenReachable\(this\.bull, \(\) =>\s*this$/,
        );
      }
    }
  });

  it("adds when connected", async () => {
    const add = vi.fn().mockResolvedValue("job");
    await expect(
      addWhenReachable(queueWith(Promise.resolve({ status: "ready" })), add),
    ).resolves.toBe("job");
  });

  it("★ throws at once while reconnecting, and never hands the job to BullMQ", async () => {
    const add = vi.fn();
    await expect(
      addWhenReachable(queueWith(Promise.resolve({ status: "reconnecting" })), add),
    ).rejects.toBeInstanceOf(QueueUnavailableError);
    expect(add).not.toHaveBeenCalled();
  });

  it("★ gives up after PRODUCER_TIMEOUT_MS when the first connection never opens", async () => {
    vi.useFakeTimers();
    try {
      const add = vi.fn();
      const pending = addWhenReachable(queueWith(new Promise(() => undefined)), add);
      const assertion = expect(pending).rejects.toThrow(
        "Redis unavailable, job not queued on email",
      );
      await vi.advanceTimersByTimeAsync(PRODUCER_TIMEOUT_MS);
      await assertion;
      expect(add).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
