import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { backgroundIdle } from "./common/background.js";
import type { ServerlessSweeps } from "./serverless-jobs.js";

export { backgroundIdle };

interface EmbeddedApi {
  origin: string;
  sweeps: ServerlessSweeps;
}

let api: Promise<EmbeddedApi> | undefined;

/**
 * The API inside the website's Vercel function (apps/web/src/app/api/v1/[...path]/route.ts):
 * the same Nest app as main.ts, started once per instance on a private loopback port that
 * the route forwards to. No worker, so queued jobs run inline (JOBS_INLINE) and sweeps run
 * as traffic arrives; no Socket.IO and no queue board, which need a long-lived server.
 */
export function embeddedApi(): Promise<EmbeddedApi> {
  api ??= start().catch((error: unknown) => {
    api = undefined;
    throw error;
  });
  return api;
}

/** What a Vercel deployment can't set itself or shouldn't have to. */
function applyVercelDefaults(env: NodeJS.ProcessEnv): void {
  const hosts = [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL, env.VERCEL_URL].filter(
    (host): host is string => Boolean(host),
  );
  env.WEB_ORIGIN ??= [...new Set(hosts)].map((host) => `https://${host}`).join(",") || undefined;
  // Upstash from the Vercel Marketplace names its URL KV_URL too, and may hand out
  // redis:// although it only accepts TLS.
  env.REDIS_URL ??= env.KV_URL;
  if (
    env.REDIS_URL?.startsWith("redis://") &&
    new URL(env.REDIS_URL).hostname.endsWith(".upstash.io")
  ) {
    env.REDIS_URL = `rediss://${env.REDIS_URL.slice("redis://".length)}`;
  }
  env.JOBS_INLINE ??= "true";
  env.EMAIL_OFF ??= env.RESEND_API_KEY ? "false" : "true";
  // Unused with email off or Resend, but the schema wants them.
  env.SMTP_HOST ??= "localhost";
  env.SMTP_PORT ??= "1025";
  env.PAYMENT_PROVIDER ??= "demo";
  // Vercel sets X-Forwarded-For to the client's IP itself (it overwrites what a client sent).
  env.TRUST_PROXY_HOPS ??= "1";
}

/**
 * The website's bundler loads external packages in parallel. nestjs-zod `require`s the
 * ESM @nestjs/swagger once, when it loads, and if swagger is half-loaded then it keeps
 * ZodResponse broken for good (every route answers 500). So: swagger, then nestjs-zod,
 * then the app. The check names the real error in the logs if it still fails.
 */
async function loadSwaggerFirst(): Promise<void> {
  await import("@nestjs/swagger");
  try {
    // Bundled, this file may not resolve nestjs-zod itself: then only the log is lost.
    const { createRequire } = await import("node:module");
    createRequire(createRequire(import.meta.url).resolve("nestjs-zod"))("@nestjs/swagger");
  } catch (error) {
    console.error("Check: nestjs-zod loading @nestjs/swagger failed:", error);
  }
  await import("nestjs-zod");
}

async function start(): Promise<EmbeddedApi> {
  applyVercelDefaults(process.env);
  await loadSwaggerFirst();
  const [{ NestFactory }, { Logger: PinoLogger }, { AppModule }, { configureApp }, config, jobs] =
    await Promise.all([
      import("@nestjs/core"),
      import("nestjs-pino"),
      import("./app.module.js"),
      import("./app.setup.js"),
      import("./config/config.module.js"),
      import("./serverless-jobs.js"),
    ]);
  const { env } = config.loadConfig();
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(PinoLogger));
  configureApp(app, env, { websockets: false });
  jobs.registerInlineJobs(app);
  await app.listen(0, "127.0.0.1");
  const { port } = (app.getHttpServer() as Server).address() as AddressInfo;
  return { origin: `http://127.0.0.1:${port}`, sweeps: new jobs.ServerlessSweeps(app) };
}
