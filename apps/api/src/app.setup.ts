import type { INestApplication } from "@nestjs/common";
import type { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface.js";
import { API_PREFIX } from "@shelfwise/shared";

import { applyRequestId, REQUEST_ID_HEADER } from "./common/request-id.js";
import { applySecurityHeaders } from "./common/security.js";
import { SocketIoAdapter } from "./common/socket-adapter.js";
import { setupSwagger } from "./common/swagger.js";
import type { Env } from "./config/env.js";

/**
 * The web app sends cookies, so origins are named exactly, never `*`. Requests without an
 * Origin (the Next.js server, Stripe's webhook) aren't affected.
 */
export function corsOptions(env: Pick<Env, "WEB_ORIGIN">): CorsOptions {
  return {
    origin: env.WEB_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", REQUEST_ID_HEADER],
    // Shown on the web app's error screen.
    exposedHeaders: [REQUEST_ID_HEADER],
    // Chrome caps preflight caching at 2 hours.
    maxAge: 7200,
  };
}

/**
 * Shared by main.ts and the tests. Order matters: the request id comes first so every
 * response carries it, and Swagger comes last so its document shows prefixed paths.
 */
export function configureApp(
  app: INestApplication,
  env: Pick<Env, "WEB_ORIGIN">,
  { websockets = true }: { websockets?: boolean } = {},
): void {
  applyRequestId(app);
  applySecurityHeaders(app);
  app.setGlobalPrefix(API_PREFIX.replace(/^\//, ""));
  app.enableCors(corsOptions(env));
  // A serverless function can't hold a socket open; the admin feed polls there instead.
  if (websockets) app.useWebSocketAdapter(new SocketIoAdapter(app, env.WEB_ORIGIN));
  setupSwagger(app);
}
