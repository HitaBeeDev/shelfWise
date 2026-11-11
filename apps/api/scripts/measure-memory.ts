/**
 * Memory budget check for Render's free tier (512 MB): CHECKLIST 9. Boots the *built* API
 * (`dist/`, what Render runs), serves requests, loads the embedding model and embeds
 * the way production will, then prints RSS at each step and the peak.
 *
 *   pnpm --filter @shelfwise/api build
 *   pnpm --filter @shelfwise/api memory:check            # on this machine
 *
 * The number that counts is Render's own memory metric for the deployed service (Linux,
 * 512 MB): check it after deploying (docs/DEPLOYMENT.md).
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
    process.env.DATABASE_URL ?? "postgresql://shelfwise:shelfwise@localhost:5433/shelfwise",
  REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
  SMTP_HOST: process.env.SMTP_HOST ?? "localhost",
  SMTP_PORT: process.env.SMTP_PORT ?? "1025",
});

record("node started");

const { NestFactory } = await import("@nestjs/core");
const { Logger } = await import("nestjs-pino");
/**
 * The compiled module from dist/ (what Node can run: the source has decorators), typed
 * from its source so type-checking and lint work before a build, e.g. in CI.
 */
const fromDist = <T>(path: string) =>
  import(new URL(`../dist/${path}`, import.meta.url).href) as Promise<T>;

const { AppModule } = await fromDist<typeof import("../src/app.module.ts")>("app.module.js");
const { configureApp } = await fromDist<typeof import("../src/app.setup.ts")>("app.setup.js");
const { loadConfig } =
  await fromDist<typeof import("../src/config/config.module.ts")>("config/config.module.js");
const { EmbeddingService } = await fromDist<
  typeof import("../src/embeddings/embedding.service.ts")
>("embeddings/embedding.service.js");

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

  // The app's own embedding service, which starts loading the model at boot: loading a
  // second copy here (as this probe once did) double-counts ~300 MB.
  const embeddings = app.get(EmbeddingService);
  await embeddings.warmUp();
  const embed = (texts: string[]) => embeddings.embed(texts);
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
