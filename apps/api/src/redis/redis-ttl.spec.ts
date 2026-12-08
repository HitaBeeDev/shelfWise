import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/*
 * Every key the app writes must expire: the queues need `noeviction`, so a cache key
 * without a TTL would fill Redis for good and start failing queue writes. A `set` needs
 * EX/PX; a collection write needs an `expire` in the same chain.
 */
const SRC = new URL("../", import.meta.url).pathname;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sources(path);
    return name.endsWith(".ts") && !name.endsWith(".spec.ts") ? [path] : [];
  });
}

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
    expect(chains.some(({ c }) => /\.set\(/.test(c))).toBe(true);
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
