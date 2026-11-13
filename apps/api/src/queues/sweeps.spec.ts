import { nextRun, type Sweep, SweepScheduler } from "./sweeps.js";

describe("nextRun", () => {
  it("reads the pattern in the sweep's time zone", () => {
    // 03:15 Berlin in November (CET, UTC+1) is 02:15 UTC.
    expect(nextRun("15 3 * * *", new Date("2026-11-13T10:00:00Z"), "Europe/Berlin")).toEqual(
      new Date("2026-11-14T02:15:00Z"),
    );
    // In July (CEST, UTC+2) it is 01:15 UTC.
    expect(nextRun("15 3 * * *", new Date("2026-07-01T10:00:00Z"), "Europe/Berlin")).toEqual(
      new Date("2026-07-02T01:15:00Z"),
    );
  });

  it("every 15 minutes, and at minute 5 of every hour (UTC)", () => {
    expect(nextRun("*/15 * * * *", new Date("2026-11-13T10:07:30Z"))).toEqual(
      new Date("2026-11-13T10:15:00Z"),
    );
    expect(nextRun("5 * * * *", new Date("2026-11-13T10:05:00Z"))).toEqual(
      new Date("2026-11-13T11:05:00Z"),
    );
  });
});

describe("SweepScheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-13T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  const sweepWith = (run: () => Promise<unknown>): Sweep => ({
    name: "every-15",
    pattern: "*/15 * * * *",
    run,
  });

  it("★ runs a sweep at each time its pattern names, and keeps going", async () => {
    const run = vi.fn().mockResolvedValue(undefined);
    const scheduler = new SweepScheduler();
    scheduler.start([sweepWith(run)]);
    await vi.advanceTimersByTimeAsync(14 * 60_000);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000); // 10:15
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30 * 60_000); // 10:30, 10:45
    expect(run).toHaveBeenCalledTimes(3);
    await scheduler.onModuleDestroy();
  });

  it("keeps the schedule after a failed run (the next run is the retry)", async () => {
    const run = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue(undefined);
    const scheduler = new SweepScheduler();
    scheduler.start([sweepWith(run)]);
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(run).toHaveBeenCalledTimes(2);
    await scheduler.onModuleDestroy();
  });

  it("skips a run while the previous one is still going, instead of stacking them", async () => {
    let release!: () => void;
    const slow = sweepWith(() => new Promise<void>((r) => (release = r)));
    const scheduler = new SweepScheduler();
    const first = scheduler.runNow(slow);
    expect(await scheduler.runNow(slow)).toBe("skipped: still running");
    release();
    expect(await first).toBe("ran");
  });

  it("stops firing once the worker shuts down", async () => {
    const run = vi.fn().mockResolvedValue(undefined);
    const scheduler = new SweepScheduler();
    scheduler.start([sweepWith(run)]);
    await scheduler.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(run).not.toHaveBeenCalled();
  });
});
