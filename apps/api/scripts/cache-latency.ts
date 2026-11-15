/**
 * `pnpm cache:latency` (CHECKLIST 16): what the Redis response cache saves. Boots the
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
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";

process.env.LOG_LEVEL ??= "warn";
// Own Redis database: flushing it can't touch the dev cache or the queues in db 0.
process.env.REDIS_URL = `${(process.env.REDIS_URL ?? "redis://localhost:6379").replace(/\/\d*$/, "")}/3`;
const ROUNDS = 40;

/** The compiled module from dist/, typed from its source (as in search-latency.ts). */
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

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
const { ResponseCache, formatStats } =
  await fromDist<typeof import("../src/cache/response-cache.ts")>("cache/response-cache.js");
const { percentile } = await fromDist<typeof import("../src/modules/search/eval-metrics.ts")>(
  "modules/search/eval-metrics.js",
);

const app = await NestFactory.create(AppModule, { logger: ["error", "warn"] });
configureApp(app, app.get(AppConfig).env);
await app.listen(0);
const base = `${await app.getUrl()}${API_PREFIX}`.replace("[::1]", "localhost");
const prisma = app.get(PrismaService);
const redis = app.get(RedisService);
const cache = app.get(ResponseCache);

/** A book with similar books and other editions: the heaviest detail page. */
const [book] = await prisma.$queryRaw<{ slug: string }[]>`
  SELECT p.slug FROM products p
  WHERE p.is_active AND (SELECT count(*) FROM products o WHERE o.work_id = p.work_id) > 1
  ORDER BY p.slug LIMIT 1`;
const slug = book?.slug ?? (await prisma.product.findFirstOrThrow({ select: { slug: true } })).slug;
const [genre] = await prisma.$queryRaw<{ slug: string }[]>`
  SELECT slug FROM genres WHERE parent_id IS NULL ORDER BY slug LIMIT 1`;

const routes = [
  ["GET /genres", "/genres"],
  ["GET /books", "/books"],
  [
    "GET /books (genre, price, sort)",
    `/books?genre=${genre?.slug}&priceMaxCents=2000&sort=price_asc`,
  ],
  ["GET /books/:slug", `/books/${slug}`],
  ["GET /books/:slug/similar", `/books/${slug}/similar`],
] as const;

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
const counters = formatStats(cache.snapshot());

const versionRows = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
const countRows = await prisma.$queryRaw<{ books: number }[]>`
  SELECT count(*)::int AS books FROM products WHERE is_active`;
const books = countRows[0]!.books;
await redis.flushdb();
await app.close();

const summary = routes.map(([label], i) => {
  const { miss, hit } = samples[i]!;
  const missP50 = percentile(miss, 50)!;
  const hitP50 = percentile(hit, 50)!;
  return {
    label,
    missP50,
    missP95: percentile(miss, 95)!,
    hitP50,
    hitP95: percentile(hit, 95)!,
    speedup: missP50 / hitP50,
  };
});
const ms = (n: number) => `${n.toFixed(1)} ms`;
const machine = `${cpus()[0]?.model ?? "unknown CPU"}, Node ${process.version}, ${versionRows[0]!.version.split(" on ")[0]}, Redis local`;

console.log(`\nCache latency: ${ROUNDS} rounds per route over HTTP, ${books} active books`);
console.log(machine);
for (const s of summary)
  console.log(
    `  ${s.label.padEnd(32)} miss p50 ${ms(s.missP50).padStart(9)} p95 ${ms(s.missP95).padStart(9)}   ` +
      `hit p50 ${ms(s.hitP50).padStart(8)} p95 ${ms(s.hitP95).padStart(8)}   ×${s.speedup.toFixed(1)}`,
  );
console.log(`  Counters: ${counters}`);

const START = "<!-- cache-latency:start -->";
const END = "<!-- cache-latency:end -->";
const block = [
  START,
  "",
  `Generated by \`pnpm cache:latency\` on ${new Date().toISOString().slice(0, 10)}: ${ROUNDS} rounds per route after a warm-up round, over HTTP against the built app, ${books} active books. Local machine: ${machine}. Do not edit by hand.`,
  "",
  "| Route | Miss p50 | Miss p95 | Hit p50 | Hit p95 | p50 speed-up |",
  "| --- | --: | --: | --: | --: | --: |",
  ...summary.map(
    (s) =>
      `| ${s.label} | ${ms(s.missP50)} | ${ms(s.missP95)} | ${ms(s.hitP50)} | ${ms(s.hitP95)} | ×${s.speedup.toFixed(1)} |`,
  ),
  "",
  `Counter line for the run (hits/misses per cached response; every round is one miss then one hit): \`${counters}\``,
  "",
  END,
].join("\n");
const docUrl = new URL("../../../docs/PERFORMANCE.md", import.meta.url);
const doc = readFileSync(docUrl, "utf8");
if (!doc.includes(START) || !doc.includes(END))
  throw new Error("docs/PERFORMANCE.md lost its cache-latency markers");
writeFileSync(
  docUrl,
  doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length),
);
console.log("\nWritten to docs/PERFORMANCE.md");
