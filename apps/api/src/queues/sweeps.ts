import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { CronExpressionParser } from "cron-parser";

export interface Sweep {
  name: string;
  pattern: string;
  /** UTC when unset. */
  tz?: string;
  run: () => Promise<unknown>;
}

export function nextRun(pattern: string, from: Date, tz?: string): Date {
  return CronExpressionParser.parse(pattern, { currentDate: from, tz }).next().toDate();
}

/**
 * In-process timers instead of BullMQ job schedulers: a pending delayed job makes a
 * worker re-poll Redis every 10 s whatever `drainDelay` says, ~17 000 commands a day per
 * queue against a free tier of 500 000 a month.
 *
 * Every sweep is safe to run twice, so overlapping workers only cost duplicate work. A
 * sweep still running at its next time is skipped, and the next run is the retry.
 */
@Injectable()
export class SweepScheduler implements OnModuleDestroy {
  private readonly log = new Logger("Sweeps");
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly running = new Map<string, Promise<void>>();
  private stopped = false;

  /** Idempotent per name. */
  start(sweeps: readonly Sweep[], now: () => Date = () => new Date()): void {
    for (const sweep of sweeps) {
      if (this.timers.has(sweep.name)) continue;
      this.schedule(sweep, now);
    }
    this.log.log(
      `Scheduled: ${sweeps.map((s) => `${s.name} (${s.pattern}${s.tz ? ` ${s.tz}` : ""})`).join(", ")}`,
    );
  }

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

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    await Promise.allSettled(this.running.values());
  }
}
