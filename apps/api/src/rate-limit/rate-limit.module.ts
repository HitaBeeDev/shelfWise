import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

import { type ExecutionContext, Module, type OnModuleInit } from "@nestjs/common";
import { APP_GUARD, HttpAdapterHost } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import type { Request } from "express";

import { AppConfig } from "../config/config.module.js";
import { RATE_LIMIT_TIERS, type RateLimitTier, tierFor } from "./rate-limits.js";
import { RedisThrottlerStorage } from "./redis-throttler.storage.js";

/** The web app's server sends INTERNAL_API_SECRET in this header (server-api.ts). */
export const INTERNAL_SECRET_HEADER = "x-internal-secret";
/**
 * With the secret, the web server may name the visitor it is asking for (its uncached
 * search): that visitor's IP is then limited as if they had called the API directly.
 */
export const CLIENT_IP_HEADER = "x-client-ip";

const tierOf = (context: ExecutionContext): RateLimitTier | null => {
  const req = context.switchToHttp().getRequest<Request>();
  const route = req.route as { path?: string } | undefined;
  return route?.path ? tierFor(req.method, route.path) : "default";
};

function isInternal(req: Request, secret: string | undefined): boolean {
  const sent = req.headers[INTERNAL_SECRET_HEADER];
  if (!secret || typeof sent !== "string") return false;
  const [a, b] = [Buffer.from(sent), Buffer.from(secret)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The visitor the web server forwarded, only when the request carries the secret. */
function forwardedClient(req: Request, secret: string | undefined): string | null {
  const ip = req.headers[CLIENT_IP_HEADER];
  if (typeof ip !== "string" || isIP(ip) === 0) return null;
  return isInternal(req, secret) ? ip : null;
}

const requestOf = (ctx: ExecutionContext) => ctx.switchToHttp().getRequest<Request>();

/**
 * Off in tests (NODE_ENV=test): the e2e files send hundreds of requests from one IP.
 * test/rate-limit.e2e-spec.ts overrides it to true.
 */
export const RATE_LIMITS_ENABLED = Symbol("RATE_LIMITS_ENABLED");

/** Provides the storage and the switch to ThrottlerModule's async factory. */
@Module({
  providers: [
    RedisThrottlerStorage,
    {
      provide: RATE_LIMITS_ENABLED,
      inject: [AppConfig],
      useFactory: (config: AppConfig) => config.env.NODE_ENV !== "test",
    },
  ],
  exports: [RedisThrottlerStorage, RATE_LIMITS_ENABLED],
})
export class RateLimitStorageModule {}

/**
 * ★ Rate limits (CHECKLIST 16): `@nestjs/throttler` as a global guard, counts in Redis
 * (RedisThrottlerStorage), limits per route tier (rate-limits.ts), per client IP (IPv6
 * per /56, the throttler's default). One throttler named `default`, so the headers are
 * the standard `Retry-After` and `X-RateLimit-*` whatever the tier.
 *
 * The web app's server sends INTERNAL_API_SECRET: its cached catalog reads aren't
 * limited (they'd all count against a few Vercel IPs); its search names the visitor
 * (CLIENT_IP_HEADER), who is limited as usual.
 *
 * A 429 leaves in the contract's error shape (AllExceptionsFilter). Not limited: exempt
 * routes, the web server's own reads, WebSockets, the worker, tests.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [RateLimitStorageModule],
      inject: [AppConfig, RedisThrottlerStorage, RATE_LIMITS_ENABLED],
      useFactory: (config: AppConfig, storage: RedisThrottlerStorage, enabled: boolean) => ({
        storage,
        throttlers: [
          {
            name: "default",
            limit: (ctx) => RATE_LIMIT_TIERS[tierOf(ctx) ?? "default"].limit,
            ttl: (ctx) => RATE_LIMIT_TIERS[tierOf(ctx) ?? "default"].ttlMs,
          },
        ],
        // The web server's own reads (cached on Vercel, no visitor): not limited.
        skipIf: (ctx) => {
          if (!enabled || ctx.getType() !== "http" || tierOf(ctx) === null) return true;
          const req = requestOf(ctx);
          const secret = config.env.INTERNAL_API_SECRET;
          return isInternal(req, secret) && forwardedClient(req, secret) === null;
        },
        // The forwarded visitor, else the client IP (Express, after TRUST_PROXY_HOPS).
        getTracker: (raw) => {
          const req = raw as Request;
          return forwardedClient(req, config.env.INTERNAL_API_SECRET) ?? req.ip ?? "unknown";
        },
        errorMessage: "Too many requests, please wait a moment and try again",
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class RateLimitModule implements OnModuleInit {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly config: AppConfig,
  ) {}

  /** Express `trust proxy` = TRUST_PROXY_HOPS, so `req.ip` is the client (not in the worker). */
  onModuleInit(): void {
    const instance = this.adapterHost.httpAdapter?.getInstance<
      { set?: (key: string, value: unknown) => void } | undefined
    >();
    instance?.set?.("trust proxy", this.config.env.TRUST_PROXY_HOPS);
  }
}
