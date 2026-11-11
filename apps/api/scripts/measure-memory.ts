/**
 * Memory budget check for Render's free tier (512 MB): CHECKLIST 9. Boots the *built* API
 * (`dist/`, what the image runs), serves requests, loads the embedding model and embeds
 * the way production will, then prints RSS at each step and the peak.
 *
 *   pnpm --filter @shelfwise/api build
 *   pnpm --filter @shelfwise/api memory:check            # on this machine
 *   docker run --rm --memory=512m --memory-swap=512m shelfwise-api:memory \
 *     node --expose-gc scripts/measure-memory.ts         # in the real image (Linux)
 *
 * Exits 1 when the peak passes BUDGET_MB: 512 MB minus room for what isn't built yet
 * (BullMQ worker in the same process, Socket.IO, Sentry) and for traffic spikes.
 * Needs no database or Redis: both clients connect lazily.
 */
import { performance } from "node:perf_hooks";

const LIMIT_MB = 512;
/** Leave ~30 % of the instance for the worker, sockets, Sentry and spikes. */
const BUDGET_MB = 360;

const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);
const rows: { step: string; rss: number; heap: number; external: number; ms: number }[] = [];
let last = performance.now();

function record(step: string): void {
  const m = process.memoryUsage();
  const now = performance.now();
  rows.push({
    step,
    rss: mb(m.rss),
    heap: mb(m.heapUsed),
    external: mb(m.external),
    ms: Math.round(now - last),
  });
  last = now;
}

/** Env the API validates at startup; nothing here is contacted. */
Object.assign(process.env, {
  NODE_ENV: "production",
  LOG_LEVEL: "warn",
  PORT: process.env.MEASURE_PORT ?? "4999",
  WEB_ORIGIN: "https://shelfwise.example",
  REVALIDATE_SECRET: "measure-memory-placeholder-secret-000000",
  DATABASE_URL:
    process.env.DATABASE_URL ?? "postgresql://shelfwise:shelfwise@localhost:5432/shelfwise",
  REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
  SMTP_HOST: process.env.SMTP_HOST ?? "localhost",
  SMTP_PORT: process.env.SMTP_PORT ?? "1025",
});

record("node started");

const { NestFactory } = await import("@nestjs/core");
const { Logger } = await import("nestjs-pino");
const { AppModule } = await import("../dist/app.module.js");
const { configureApp } = await import("../dist/app.setup.js");
const { loadConfig } = await import("../dist/config/config.module.js");
const { loadEmbedder } = await import("../dist/embeddings/embedding-model.js");

const app = await NestFactory.create(AppModule, { bufferLogs: true });
app.useLogger(app.get(Logger));
configureApp(app, loadConfig().env);
const port = Number(process.env.PORT);
await app.listen(port);
try {
  record("API listening (all modules)");

  async function request(path: string): Promise<void> {
    const response = await fetch(`http://localhost:${port}${path}`);
    await response.arrayBuffer();
    if (!response.ok) throw new Error(`Memory probe request ${path}: HTTP ${response.status}`);
  }
  for (let i = 0; i < 200; i++) await request("/api/v1/health");
  await request("/docs/json");
  record("200 requests + Swagger served");

  const embed = await loadEmbedder();
  record("embedding model loaded");

  await embed(["ein spannender Krimi unter 12 Euro"]);
  record("first search query embedded");

  // A burst of searches arriving together, each embedding its own query.
  const queries = Array.from(
    { length: 20 },
    (_, i) => `a cozy mystery set in winter under €${i + 5}`,
  );
  await Promise.all(queries.map((q) => embed([q])));
  record("20 concurrent search queries");

  // An admin edit re-embeds one book; the longest realistic document (title, authors,
  // genres, ~1,500-character description).
  const description = "A slow-burning village mystery with an unreliable narrator. ".repeat(25);
  await embed([`The Long Winter. By Ada Example. Mystery, Crime. ${description}`]);
  record("one long book re-embedded");

  for (let round = 0; round < 5; round++) await Promise.all(queries.map((q) => embed([q])));
  global.gc?.();
  record("after 100 more queries (steady state)");

  const peakMb = Math.round(process.resourceUsage().maxRSS / 1024);
  console.log(`\nMemory on ${process.platform}/${process.arch}, Node ${process.version}\n`);
  console.table(
    rows.map((r) => ({
      step: r.step,
      "RSS MB": r.rss,
      "heap MB": r.heap,
      "external MB": r.external,
      "took ms": r.ms,
    })),
  );
  console.log(
    `Peak RSS: ${peakMb} MB of ${LIMIT_MB} MB (budget ${BUDGET_MB} MB, ${LIMIT_MB - peakMb} MB left on the instance)`,
  );
  console.log(
    "BullMQ is not implemented yet; database and Redis are not exercised. Values are MiB (2^20 bytes).",
  );

  if (peakMb > BUDGET_MB) {
    console.error(`Over budget: split the worker out or trim before deploying (CHECKLIST 21).`);
    process.exitCode = 1;
  }
} finally {
  await app.close();
}
