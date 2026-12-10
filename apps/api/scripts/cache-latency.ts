/**
 * `pnpm cache:latency`: what the Redis response cache saves. Boots the
 * built HTTP app (dist/) on a free port with its own Redis database (db 3, flushed), and
 * times every cached route over real HTTP, ROUNDS requests each after a warm-up:
 *
 * - miss: Redis flushed before each request, so the database answers and the result is
 *   stored (what every request cost before the cache, plus one GET and one MULTI);
 * - hit: the same request again, served from Redis.
 *
 * Prints p50 / p95 per route, the hit/miss counter line ResponseCache logs, and rewrites
 * the block between `<!-- cache-latency:start/end -->` in docs/PERFORMANCE.md.
 *
 *   pnpm --filter @shelfwise/api build
 *   pnpm --filter @shelfwise/api cache:latency
 *
 * Local numbers (machine, Postgres version and catalog size are printed with them):
 * production adds the network to Upstash (a hit costs a round trip there, ~1–5 ms from
 * Render Frankfurt) and to the database.
 */
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";

import { reportCacheLatency, summarizeRoutes } from "./cache-latency/report.ts";
import { cachedRoutes } from "./cache-latency/routes.ts";
import { fromDist } from "./support/dist.ts";

process.env.LOG_LEVEL ??= "warn";
// Own Redis database: flushing it can't touch the dev cache or the queues in db 0.
process.env.REDIS_URL = `${(process.env.REDIS_URL ?? "redis://localhost:6379").replace(/\/\d*$/, "")}/3`;
const ROUNDS = 40;

const { NestFactory } = await import("@nestjs/core");
const { API_PREFIX } = await import("@shelfwise/shared");
const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { configureApp } = await fromDist<typeof import("../src/app.setup.ts")>("app.setup.js");
const { AppConfig } =
  await fromDist<typeof import("../src/config/config.module.ts")>("config/config.module.js");
const { PrismaService } = await fromDist<typeof import("../src/prisma/prisma.service.ts")>(
  "prisma/prisma.service.js",
);
const { RedisService } =
  await fromDist<typeof import("../src/redis/redis.service.ts")>("redis/redis.service.js");
const { ResponseCache } =
  await fromDist<typeof import("../src/cache/response-cache.ts")>("cache/response-cache.js");
const { formatStats } =
  await fromDist<typeof import("../src/cache/cache-stats.ts")>("cache/cache-stats.js");

const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
configureApp(app, app.get(AppConfig).env);
await app.listen(0);
const base = `${await app.getUrl()}${API_PREFIX}`.replace("[::1]", "localhost");
const prisma = app.get(PrismaService);
const redis = app.get(RedisService);
const routes = await cachedRoutes(prisma);

async function time(path: string): Promise<number> {
  const start = performance.now();
  const res = await fetch(base + path);
  await res.arrayBuffer();
  const ms = performance.now() - start;
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return ms;
}

const samples = routes.map(() => ({ miss: [] as number[], hit: [] as number[] }));
for (let round = 0; round <= ROUNDS; round++) {
  for (const [i, [, path]] of routes.entries()) {
    await redis.flushdb();
    const miss = await time(path);
    const hit = await time(path);
    if (round === 0) continue; // warms connections, the query planner and V8
    samples[i]!.miss.push(miss);
    samples[i]!.hit.push(hit);
  }
}
const counters = formatStats(app.get(ResponseCache).snapshot());

const versionRows = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
const countRows = await prisma.$queryRaw<{ books: number }[]>`
  SELECT count(*)::int AS books FROM products WHERE is_active`;
const books = countRows[0]!.books;
await redis.flushdb();
await app.close();

reportCacheLatency({
  rounds: ROUNDS,
  books,
  counters,
  machine: `${cpus()[0]?.model ?? "unknown CPU"}, Node ${process.version}, ${versionRows[0]!.version.split(" on ")[0]}, Redis local`,
  summary: summarizeRoutes(routes, samples),
});
