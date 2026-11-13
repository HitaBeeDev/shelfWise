import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { CronExpressionParser } from "cron-parser";

/** A repeatable job that runs on a timer in the worker, not as a BullMQ job. */
export interface Sweep {
  name: string;
  /** Cron pattern, e.g. `*\/15 * * * *`. */
  pattern: string;
  /** Time zone the pattern is read in; UTC when unset. */
  tz?: string;
  run: () => Promise<unknown>;
}

/** The next time `pattern` fires after `from` (pure). */
export function nextRun(pattern: string, from: Date, tz?: string): Date {
  return CronExpressionParser.parse(pattern, { currentDate: from, tz }).next().toDate();
}

/**
 * ★ In-process timers for the repeatable sweeps (CHECKLIST 15, Upstash quota): order
 * expiry, stuck captures, the inventory sweep, the nightly purges.
 *
 * Why not BullMQ job schedulers: a scheduler keeps its next run as a delayed job, and a
 * BullMQ worker with a delayed job pending re-polls Redis every 10 s however high
 * `drainDelay` is (BullMQ's cap), ~17 000 commands a day per queue: the free tier is
 * 500 000 a month. Measured idle with schedulers: ~100 commands/min.
 *
 * Every sweep is safe to run twice (row locks, conditional updates, idempotent deletes),
 * so two worker instances, or a deploy overlapping the old process, only cost a little
 * duplicate work. A sweep still running when its next time comes is skipped, not
 * stacked. A failure is logged; the next run is the retry.
 */
@Injectable()
export class SweepScheduler implements OnModuleDestroy {
  private readonly log = new Logger("Sweeps");
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly running = new Map<string, Promise<void>>();
  private stopped = false;

  /** Starts every sweep's timer. Idempotent per name. */
  start(sweeps: readonly Sweep[], now: () => Date = () => new Date()): void {
    for (const sweep of sweeps) {
      if (this.timers.has(sweep.name)) continue;
      this.schedule(sweep, now);
    }
    this.log.log(
      `Scheduled: ${sweeps.map((s) => `${s.name} (${s.pattern}${s.tz ? ` ${s.tz}` : ""})`).join(", ")}`,
    );
  }

  /** Runs one sweep now, unless it is already running (tests, and the timer itself). */
  async runNow(sweep: Sweep): Promise<"ran" | "skipped: still running" | "failed"> {
    if (this.running.has(sweep.name)) {
      this.log.warn(`${sweep.name} still running: this run skipped`);
      return "skipped: still running";
    }
    let outcome: "ran" | "failed" = "ran";
    const run = (async () => {
      try {
        await sweep.run();
      } catch (error) {
        outcome = "failed";
        this.log.error(`${sweep.name} failed, next run retries: ${String(error)}`);
      }
    })();
    this.running.set(sweep.name, run);
    try {
      await run;
    } finally {
      this.running.delete(sweep.name);
    }
    return outcome;
  }

  private schedule(sweep: Sweep, now: () => Date): void {
    if (this.stopped) return;
    const at = nextRun(sweep.pattern, now(), sweep.tz);
    const timer = setTimeout(
      () => {
        void this.runNow(sweep).finally(() => this.schedule(sweep, now));
      },
      Math.max(0, at.getTime() - now().getTime()),
    );
    // Timers alone don't keep the worker alive; its BullMQ connections do.
    timer.unref();
    this.timers.set(sweep.name, timer);
  }

  /** Stops the timers and waits for running sweeps (worker shutdown). */
  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    await Promise.allSettled(this.running.values());
  }
}
