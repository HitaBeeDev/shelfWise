/**
 * Memory budget check for Render's free tier (512 MB). Boots the *built* API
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
import { BUDGET_MB, MemoryRecorder } from "./measure-memory/memory-recorder.ts";
import { setProbeEnv } from "./measure-memory/probe-env.ts";
import { fromDist } from "./support/dist.ts";

const memory = new MemoryRecorder();

setProbeEnv();
memory.record("node started");

const { NestFactory } = await import("@nestjs/core");
const { Logger } = await import("nestjs-pino");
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
  memory.record("API listening (all modules)");

  async function request(path: string): Promise<void> {
    const response = await fetch(`http://localhost:${port}${path}`);
    await response.arrayBuffer();
    if (!response.ok) throw new Error(`Memory probe request ${path}: HTTP ${response.status}`);
  }
  for (let i = 0; i < 200; i++) await request("/api/v1/health");
  await request("/docs/json");
  memory.record("200 requests + Swagger served");

  // The app's own embedding service, which starts loading the model at boot: loading a
  // second copy here (as this probe once did) double-counts ~300 MB.
  const embeddings = app.get(EmbeddingService);
  await embeddings.warmUp();
  const embed = (texts: string[]) => embeddings.embed(texts);
  memory.record("embedding model loaded");

  await embed(["ein spannender Krimi unter 12 Euro"]);
  memory.record("first search query embedded");

  // A burst of searches arriving together, each embedding its own query.
  const queries = Array.from(
    { length: 20 },
    (_, i) => `a cozy mystery set in winter under €${i + 5}`,
  );
  await Promise.all(queries.map((q) => embed([q])));
  memory.record("20 concurrent search queries");

  // An admin edit re-embeds one book; the longest realistic document (title, authors,
  // genres, ~1,500-character description).
  const description = "A slow-burning village mystery with an unreliable narrator. ".repeat(25);
  await embed([`The Long Winter. By Ada Example. Mystery, Crime. ${description}`]);
  memory.record("one long book re-embedded");

  for (let round = 0; round < 5; round++) await Promise.all(queries.map((q) => embed([q])));
  global.gc?.();
  memory.record("after 100 more queries (steady state)");

  const peakMb = memory.print();

  if (peakMb > BUDGET_MB) {
    console.error(`Over budget: split the worker out or trim before deploying (CHECKLIST 21).`);
    process.exitCode = 1;
  }
} finally {
  await app.close();
}
