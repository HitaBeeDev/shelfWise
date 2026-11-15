import type { INestApplication } from "@nestjs/common";
import type { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface.js";
import { API_PREFIX } from "@shelfwise/shared";

import { applyRequestId, REQUEST_ID_HEADER } from "./common/request-id.js";
import { applySecurityHeaders } from "./common/security.js";
import { SocketIoAdapter } from "./common/socket-adapter.js";
import { setupSwagger } from "./common/swagger.js";
import type { Env } from "./config/env.js";

/**
 * CORS (CHECKLIST 9): only the website may call the API from a browser. The web app
 * sends cookies (`credentials: "include"`: refresh token, guest cart), so the allowed
 * origin is named exactly, never `*`. A request from any other origin still reaches the
 * API, but without CORS headers the browser won't let that page read the answer.
 * Requests without an Origin (Next.js on the server, Stripe's webhook, curl) are not
 * affected.
 */
export function corsOptions(env: Pick<Env, "WEB_ORIGIN">): CorsOptions {
  return {
    origin: env.WEB_ORIGIN,
    credentials: true,
    // The contract's methods (packages/shared/src/contract.ts).
    methods: ["GET", "POST", "PATCH", "DELETE"],
    // What the web client sets beyond the CORS-safelisted headers.
    allowedHeaders: ["Content-Type", "Authorization", REQUEST_ID_HEADER],
    // So the web app can show the id on an error screen (ApiError.requestId).
    exposedHeaders: [REQUEST_ID_HEADER],
    // Browsers cache a preflight this long (Chrome caps it at 2 hours).
    maxAge: 7200,
  };
}

/**
 * Everything about the HTTP app that isn't a module: main.ts runs it before listening,
 * the tests run the same function. Order matters: Express runs middleware in the order it
 * is added, and Swagger registers its routes on the spot.
 *
 * 1. Request id: first, so every response carries `x-request-id`.
 * 2. Helmet's headers.
 * 3. Global prefix `/api/v1` for every controller (the Stripe webhook is therefore
 *    `/api/v1/payments/webhook`). Swagger stays at `/docs`.
 * 4. CORS for the website only, for REST and for Socket.IO (the `/admin` live feed).
 * 5. Swagger, last, so its document shows the prefixed paths.
 */
export function configureApp(app: INestApplication, env: Pick<Env, "WEB_ORIGIN">): void {
  applyRequestId(app);
  applySecurityHeaders(app);
  app.setGlobalPrefix(API_PREFIX.replace(/^\//, ""));
  app.enableCors(corsOptions(env));
  app.useWebSocketAdapter(new SocketIoAdapter(app, env.WEB_ORIGIN));
  setupSwagger(app);
}
