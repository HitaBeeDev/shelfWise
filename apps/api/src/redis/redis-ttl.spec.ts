import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * ★ Every key the app writes to Redis expires (CHECKLIST 15). The cache shares one Redis
 * with the queues, which must run with `noeviction`: a full Redis then refuses writes
 * instead of dropping keys, so a cache key without a TTL would fill it up for good and
 * start failing queue writes. BullMQ's own keys are managed by BullMQ (removeOnComplete /
 * removeOnFail) and aren't written through this client.
 *
 * Scans every chain on the app's Redis client (`this.redis` …): a `set` needs "EX" / "PX",
 * and a collection write (sadd, hset, zadd, lpush, rpush, incr) needs an `expire` in the
 * same chain.
 */
const SRC = new URL("../", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

/** Each statement that starts on the app's Redis client, up to its `;`. */
function redisChains(code: string): string[] {
  return [...code.matchAll(/this\.redis\b[\s\S]*?;/g)].map((m) => m[0]);
}

const WRITE_WITHOUT_TTL = /\.set\(([^()]|\([^()]*\))*\)/g;
const COLLECTION_WRITE = /\.(sadd|hset|zadd|lpush|rpush|incr|incrby|hincrby)\(/;

function problems(chain: string): string[] {
  const issues: string[] = [];
  for (const set of chain.match(WRITE_WITHOUT_TTL) ?? []) {
    if (!/"(EX|PX)"/.test(set)) issues.push(`set without EX/PX: ${set.slice(0, 60)}`);
  }
  if (COLLECTION_WRITE.test(chain) && !/\.(expire|pexpire)\(/.test(chain)) {
    issues.push(`collection write without expire: ${chain.slice(0, 60)}`);
  }
  return issues;
}

describe("Redis keys", () => {
  const files = sources(SRC).map((path) => ({
    file: relative(SRC, path),
    code: readFileSync(path, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, ""),
  }));

  it("★ all expire: every set has EX/PX, every collection write an expire", () => {
    const chains = files.flatMap(({ file, code }) => redisChains(code).map((c) => ({ file, c })));
    expect(chains.some(({ c }) => /\.set\(/.test(c))).toBe(true); // the scan sees the cache
    const found = chains.flatMap(({ file, c }) => problems(c).map((p) => `${file}: ${p}`));
    expect(found).toEqual([]);
  });

  it("would catch a key without a TTL", () => {
    expect(problems("this.redis.set(key, value);")).toHaveLength(1);
    expect(problems("this.redis.multi().sadd(tag, key).exec();")).toHaveLength(1);
    expect(
      problems('this.redis.multi().set(k, v, "EX", 60).sadd(t, k).expire(t, 600).exec();'),
    ).toEqual([]);
  });
});
