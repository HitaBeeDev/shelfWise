/**
 * `pnpm dev` for the worker process (CHECKLIST 15). The API's `nest start --watch` already
 * compiles all of src/ into dist/ (dist/worker.js included) on every change, so this
 * doesn't build: it waits for dist/worker.js, then runs it with `node --watch`, which
 * restarts the worker whenever the build rewrites it or anything it imports. (A second
 * `nest start --watch` would race the API's: both wipe and rewrite dist/.)
 *
 * Plain Node (type stripping), no build step.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const API_DIR = fileURLToPath(new URL("..", import.meta.url));
const ENTRY = "dist/worker.js";

let waited = 0;
while (!existsSync(new URL(`../${ENTRY}`, import.meta.url))) {
  if (waited === 0) console.log(`[dev-worker] waiting for the API's build to write ${ENTRY}…`);
  await sleep(500);
  waited += 500;
  if (waited >= 120_000) {
    console.error(`[dev-worker] no ${ENTRY} after 2 minutes: is the API's dev build running?`);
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
