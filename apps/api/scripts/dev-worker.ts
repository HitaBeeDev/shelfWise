/**
 * `pnpm dev` for the worker process (CHECKLIST 15). The API's `nest start --watch` already
 * compiles all of src/ into dist/ (dist/worker.js included) on every change, so this
 * doesn't build: it waits for this run's build to write dist/worker.js, then runs it with
 * `node --watch`, which restarts the worker whenever the build rewrites it or anything it
 * imports. (A second `nest start --watch` would race the API's: both wipe and rewrite
 * dist/.)
 *
 * Plain Node (type stripping), no build step.
 */
import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const API_DIR = fileURLToPath(new URL("..", import.meta.url));
const ENTRY = "dist/worker.js";
const ENTRY_URL = new URL(`../${ENTRY}`, import.meta.url);

/** mtime of the built entry, or 0 while it doesn't exist. */
const builtAt = () => statSync(ENTRY_URL, { throwIfNoEntry: false })?.mtimeMs ?? 0;

// A dist/worker.js left over from the last run doesn't count: the API's build starts by
// wiping dist/ (deleteOutDir), so running the stale file crashes with MODULE_NOT_FOUND.
// Wait for one written after we started, then for it to stop changing so the files it
// imports are written too.
const startedAt = Date.now();
let waited = 0;
let lastSeen = 0;
let stableFor = 0;
for (;;) {
  const mtime = builtAt();
  if (mtime > startedAt) {
    stableFor = mtime === lastSeen ? stableFor + 500 : 0;
    lastSeen = mtime;
    if (stableFor >= 1_500) break;
  }
  if (waited === 0) console.log(`[dev-worker] waiting for the API's build to write ${ENTRY}…`);
  await sleep(500);
  waited += 500;
  if (waited >= 120_000) {
    console.error(
      `[dev-worker] no fresh ${ENTRY} after 2 minutes: is the API's dev build running?`,
    );
    process.exit(1);
  }
}

const child = spawn(process.execPath, ["--watch", "--env-file-if-exists=.env", ENTRY], {
  cwd: API_DIR,
  stdio: "inherit",
});
// Ctrl+C / turbo stopping dev: pass it on so the worker closes its queues cleanly.
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
