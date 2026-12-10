import { performance } from "node:perf_hooks";

const LIMIT_MB = 512;
/** Leave ~30 % of the instance for the worker, sockets, Sentry and spikes. */
export const BUDGET_MB = 360;

const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);

/** Memory and time at each step of the probe. */
export class MemoryRecorder {
  private readonly rows: {
    step: string;
    rss: number;
    heap: number;
    external: number;
    ms: number;
  }[] = [];
  private last = performance.now();

  record(step: string): void {
    const m = process.memoryUsage();
    const now = performance.now();
    this.rows.push({
      step,
      rss: mb(m.rss),
      heap: mb(m.heapUsed),
      external: mb(m.external),
      ms: Math.round(now - this.last),
    });
    this.last = now;
  }

  /** Prints every step and the peak; returns the peak RSS in MB. */
  print(): number {
    const peakMb = Math.round(process.resourceUsage().maxRSS / 1024);
    console.log(`\nMemory on ${process.platform}/${process.arch}, Node ${process.version}\n`);
    console.table(
      this.rows.map((r) => ({
        step: r.step,
        "RSS MB": r.rss,
        "heap MB": r.heap,
        "external MB": r.external,
        "took ms": r.ms,
      })),
    );
    console.log(
      `Peak RSS: ${peakMb} MB of ${LIMIT_MB} MB (budget ${BUDGET_MB} MB, ${LIMIT_MB - peakMb} MB left on the instance)`,
    );
    console.log(
      "BullMQ is not implemented yet; database and Redis are not exercised. Values are MiB (2^20 bytes).",
    );
    return peakMb;
  }
}
