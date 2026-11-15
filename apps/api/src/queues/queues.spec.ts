import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { WORKER_QUEUES } from "../worker-app.js";
import {
  addWhenReachable,
  PRODUCER_TIMEOUT_MS,
  QUEUE_DEFAULTS,
  QUEUES,
  QueueUnavailableError,
} from "./queues.js";

/*
 * ★ The queues (CHECKLIST 15): `email`, `inventory`, `embeddings`, `maintenance`, plus
 * `payments` (14.2). One registry; these fail when a queue is named anywhere else, or one
 * lacks a retry policy.
 */
const SRC = new URL("../", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

const files = sources(SRC).map((path) => ({
  file: relative(SRC, path),
  code: readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""),
}));

/** `new Queue(…)` / `new Worker(…)` whose name is a string literal, not a QUEUES entry. */
const LITERAL_NAME = /new (?:Queue|Worker)(?:<[^>]*>)?\(\s*["'`]/;
/** A queue name constant defined with its own string instead of `QUEUES.x`. */
const OWN_NAME = /export const \w+_QUEUE\s*=\s*["'`]/;

describe("queues", () => {
  it("are the five in the registry, each named once", () => {
    expect(Object.values(QUEUES)).toEqual([
      "email",
      "inventory",
      "embeddings",
      "maintenance",
      "payments",
    ]);
    expect(new Set(Object.values(QUEUES)).size).toBe(Object.keys(QUEUES).length);
  });

  it("each retry with exponential backoff and keep failed jobs for inspection", () => {
    for (const name of Object.values(QUEUES)) {
      const options = QUEUE_DEFAULTS[name];
      expect(options.attempts, name).toBeGreaterThan(1);
      expect(options.backoff, name).toMatchObject({ type: "exponential" });
      expect(options.removeOnFail, name).toBe(false);
    }
  });

  it("are never named outside the registry", () => {
    const offenders = files.flatMap(({ file, code }) =>
      file === "queues/queues.ts" || !(LITERAL_NAME.test(code) || OWN_NAME.test(code))
        ? []
        : [file],
    );
    expect(offenders).toEqual([]);
    // The check itself catches both shapes.
    expect(LITERAL_NAME.test('new Queue<Job>("emails", { connection })')).toBe(true);
    expect(LITERAL_NAME.test("new Worker(QUEUES.email, run)")).toBe(false);
    expect(OWN_NAME.test('export const STOCK_QUEUE = "stock";')).toBe(true);
  });

  it("are only processed when registered: the worker's queues are all in the registry", () => {
    for (const name of WORKER_QUEUES) expect(Object.values(QUEUES)).toContain(name);
  });
});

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
