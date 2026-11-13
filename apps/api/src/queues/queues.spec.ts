import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { WORKER_QUEUES } from "../worker-app.js";
import { QUEUE_DEFAULTS, QUEUES } from "./queues.js";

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
