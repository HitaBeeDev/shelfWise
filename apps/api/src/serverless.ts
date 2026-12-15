import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

let origin: Promise<string> | undefined;

/**
 * The API inside the website's Vercel function (apps/web/src/app/api/v1/[...path]/route.ts):
 * the same Nest app as main.ts, started once per instance on a private loopback port that
 * the route forwards to. No Socket.IO and no queue board: a function can't keep a
 * connection open.
 */
export function apiOrigin(): Promise<string> {
  origin ??= start().catch((error: unknown) => {
    origin = undefined;
    throw error;
  });
  return origin;
}

async function start(): Promise<string> {
  // The website's bundler loads external packages in parallel; nestjs-zod `require`s
  // @nestjs/swagger and silently drops ZodResponse if swagger is still half-loaded. Load
  // swagger first, then the app.
  await import("@nestjs/swagger");
  const [{ NestFactory }, { Logger: PinoLogger }, { AppModule }, { configureApp }, { loadConfig }] =
    await Promise.all([
      import("@nestjs/core"),
      import("nestjs-pino"),
      import("./app.module.js"),
      import("./app.setup.js"),
      import("./config/config.module.js"),
    ]);
  const { env } = loadConfig();
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(PinoLogger));
  configureApp(app, env, { websockets: false });
  await app.listen(0, "127.0.0.1");
  const server = app.getHttpServer() as Server;
  const { port } = server.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}
