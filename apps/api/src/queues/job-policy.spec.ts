import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { ACCOUNT_EMAIL_OPTIONS, accountEmailJobId, emailJobId } from "./email.queue.js";
import { embedJobId } from "./embeddings.queue.js";
import { captureJobId } from "./payments.queue.js";
import { QUEUE_DEFAULTS, QUEUES, WORKER_POLLING } from "./queues.js";

/*
 * ★ The job policy (CHECKLIST 15): retries with exponential backoff, failed jobs kept for
 * inspection, deterministic job ids for dedupe. One test over every queue and every place
 * a job is added, so a new producer can't quietly skip it.
 *
 * Deliberate exceptions, each with its reason:
 * - `inventory.queue.ts` (check-stock): no job id. The check is idempotent (a conditional
 *   UPDATE), and a fixed id would make BullMQ ignore every later check of the same books
 *   once one had completed.
 * - account emails: deleted when failed too (`removeOnFail: true`): their payload is a
 *   live link token (10.1), which must not sit in Redis.
 * - repeatable sweeps (payments, inventory): one attempt; the next scheduled run is the retry.
 */
const SRC = new URL("../", import.meta.url).pathname;
const NO_JOB_ID: Record<string, string> = {
  "queues/inventory.queue.ts": "idempotent check; a fixed id would block later checks",
};

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

/** The text from the "(" at `start` to its matching ")". */
function call(text: string, start: number): string {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

/** Every `.add(…)` / `.addBulk(…)` on a BullMQ queue (`this.bull` / `queue`). */
function jobAdds(code: string): string[] {
  return [...code.matchAll(/\b(?:bull|queue)\.(?:add|addBulk)\(/g)].map((m) =>
    call(code, m.index + m[0].length - 1),
  );
}

const files = sources(SRC).map((path) => ({
  file: relative(SRC, path),
  code: readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""),
}));

describe("job policy", () => {
  it("★ every queue retries with exponential backoff and keeps failed jobs", () => {
    for (const name of Object.values(QUEUES)) {
      expect(QUEUE_DEFAULTS[name].attempts, name).toBeGreaterThan(1);
      expect(QUEUE_DEFAULTS[name].backoff, name).toMatchObject({ type: "exponential" });
      expect(QUEUE_DEFAULTS[name].removeOnFail, name).toBe(false);
    }
  });

  it("★ every job is added with a deterministic id, except the listed ones", () => {
    const adds = files.flatMap(({ file, code }) => jobAdds(code).map((text) => ({ file, text })));
    expect(adds.length).toBeGreaterThanOrEqual(6); // the scan sees the producers
    const missing = adds.filter((a) => !/\bjobId\b/.test(a.text) && !(a.file in NO_JOB_ID));
    expect(missing.map((a) => `${a.file}: ${a.text.slice(0, 60)}`)).toEqual([]);
    // Every exception is still real (remove it from the list when it isn't).
    for (const file of Object.keys(NO_JOB_ID)) {
      expect(
        adds.some((a) => a.file === file && !/\bjobId\b/.test(a.text)),
        file,
      ).toBe(true);
    }
  });

  it("builds the same id for the same work, a different one for different work", () => {
    expect(emailJobId("order-confirmation", "o-1")).toBe("email-order-confirmation-o-1");
    expect(emailJobId("order-confirmation", "o-1")).not.toBe(emailJobId("order-shipped", "o-1"));
    expect(captureJobId("o-1")).toBe("capture-o-1");
    expect(embedJobId("p-1", "a".repeat(64))).not.toBe(embedJobId("p-1", "b".repeat(64)));
    expect(accountEmailJobId("verify-email", "t-1")).toBe(accountEmailJobId("verify-email", "t-1"));
  });

  it("never uses ':' in a job id (BullMQ refuses custom ids with ':')", () => {
    for (const id of [
      emailJobId("order-confirmation", "o-1"),
      captureJobId("o-1"),
      embedJobId("p-1", "a".repeat(64)),
      accountEmailJobId("password-reset", "t-1"),
    ]) {
      expect(id).not.toContain(":");
    }
  });

  it("deletes a failed account email anyway: its token must not sit in Redis", () => {
    expect(ACCOUNT_EMAIL_OPTIONS.removeOnFail).toBe(true);
    expect(ACCOUNT_EMAIL_OPTIONS.backoff.type).toBe("exponential");
  });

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

  it("would catch a producer without a job id", () => {
    const [text] = jobAdds('await this.bull.add("x", { orderId })');
    expect(/\bjobId\b/.test(text!)).toBe(false);
    expect(
      jobAdds("await this.bull.addBulk(rows.map((r) => ({ opts: { jobId: r.id } })))"),
    ).toHaveLength(1);
  });
});
