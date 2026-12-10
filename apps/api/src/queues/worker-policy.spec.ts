import { WORKER_POLLING } from "./queues.js";
import { sourceFiles as files } from "./source-policy.fixture.js";
import { call } from "./source-policy.fixture.js";

describe("worker policy", () => {
  it("★ every worker uses the tuned polling (Upstash quota), and no BullMQ scheduler remains", () => {
    const workers = files.flatMap(({ file, code }) =>
      [...code.matchAll(/new Worker(?:<[^(]*>)?\(/g)].map((m) => ({
        file,
        text: call(code, m.index + m[0].length - 1),
      })),
    );
    expect(workers.length).toBeGreaterThanOrEqual(4);
    expect(workers.filter((w) => !w.text.includes("workerOptions(")).map((w) => w.file)).toEqual(
      [],
    );
    // A job scheduler's delayed next run makes its worker poll every 10 s: sweeps use timers.
    expect(files.filter((f) => /upsertJobScheduler\(/.test(f.code)).map((f) => f.file)).toEqual([]);
    expect(WORKER_POLLING).toEqual({ drainDelay: 300, stalledInterval: 300_000 });
  });
});
