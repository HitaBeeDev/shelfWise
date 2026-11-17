import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";

const SCRIPT = join(import.meta.dirname, "setup-env.mjs");
const ROOT = join(import.meta.dirname, "..");
const KEY = "REVALIDATE_SECRET";

let dirs: string[] = [];

/** A scratch repo: the real example files, plus whatever env files the case starts with. */
function repo(files: { api?: string; web?: string } = {}): string {
  const dir = mkdtempSync(join(tmpdir(), "setup-env-"));
  dirs.push(dir);
  for (const app of ["api", "web"]) mkdirSync(join(dir, "apps", app), { recursive: true });
  for (const example of ["apps/api/.env.example", "apps/web/.env.example"]) {
    writeFileSync(join(dir, example), readFileSync(join(ROOT, example)));
  }
  if (files.api !== undefined) writeFileSync(join(dir, "apps/api/.env"), files.api);
  if (files.web !== undefined) writeFileSync(join(dir, "apps/web/.env.local"), files.web);
  return dir;
}

const run = (dir: string) => execFileSync("node", [SCRIPT], { cwd: dir, encoding: "utf8" });
const secretIn = (dir: string, file: string) =>
  new RegExp(`^${KEY}=(.*)$`, "m").exec(readFileSync(join(dir, file), "utf8"))?.[1] ?? null;

afterEach(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  dirs = [];
});

describe("setup-env REVALIDATE_SECRET", () => {
  it("gives a fresh checkout one shared secret, so admin edits refresh cached pages", () => {
    const dir = repo();
    run(dir);
    const api = secretIn(dir, "apps/api/.env");
    assert.ok(api && api.length >= 32, "a secret the API's env check accepts");
    assert.equal(secretIn(dir, "apps/web/.env.local"), api);
  });

  it("copies an existing secret to the app that lacks it, and never changes a set one", () => {
    const dir = repo({
      api: `PORT=4000\n${KEY}=${"a".repeat(40)}\n`,
      web: "NEXT_PUBLIC_API_URL=x\n",
    });
    run(dir);
    assert.equal(secretIn(dir, "apps/api/.env"), "a".repeat(40));
    assert.equal(secretIn(dir, "apps/web/.env.local"), "a".repeat(40));
    assert.match(
      readFileSync(join(dir, "apps/web/.env.local"), "utf8"),
      /^NEXT_PUBLIC_API_URL=x$/m,
    );
  });

  it("leaves two different secrets alone and says so", () => {
    const dir = repo({ api: `${KEY}=${"a".repeat(40)}\n`, web: `${KEY}=${"b".repeat(40)}\n` });
    const { stderr } = spawnSync("node", [SCRIPT], { cwd: dir, encoding: "utf8" });
    assert.match(stderr, /REVALIDATE_SECRET differs/);
    assert.equal(secretIn(dir, "apps/api/.env"), "a".repeat(40));
    assert.equal(secretIn(dir, "apps/web/.env.local"), "b".repeat(40));
  });

  it("changes nothing on the next run", () => {
    const dir = repo();
    run(dir);
    const before = [
      readFileSync(join(dir, "apps/api/.env"), "utf8"),
      readFileSync(join(dir, "apps/web/.env.local"), "utf8"),
    ];
    assert.equal(run(dir), "");
    assert.deepEqual(
      [
        readFileSync(join(dir, "apps/api/.env"), "utf8"),
        readFileSync(join(dir, "apps/web/.env.local"), "utf8"),
      ],
      before,
    );
  });
});
