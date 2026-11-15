import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";

import { AppConfig } from "../config/config.module.js";

/**
 * `ECONNREFUSED`, `ETIMEDOUT`, … or the message; never the URL (it holds the password).
 * Connecting to `localhost` tries IPv6 and IPv4 and fails with an AggregateError whose own
 * message is empty, so its first cause is used.
 */
export function describeError(error: Error): string {
  const cause =
    error instanceof AggregateError && error.errors[0] instanceof Error ? error.errors[0] : error;
  const code = (cause as NodeJS.ErrnoException).code;
  return code ?? (cause.message || cause.name);
}

/**
 * The API's Redis client (Upstash in production): the readiness check, the response
 * cache (ResponseCache) and refresh-token sessions (SessionStore). BullMQ opens its own connections (it needs
 * `maxRetriesPerRequest: null`, which suits queues but not request-time commands).
 *
 * - Connects on the first command, not at boot, like PrismaService: Redis briefly
 *   unreachable during a deploy shouldn't crash the API; `/health/ready` reports it.
 * - A command fails after one retry instead of hanging while Redis is down; callers that
 *   can skip Redis check `isReady` first and don't wait at all.
 * - Closed on shutdown, so its socket doesn't keep the process alive.
 */
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  private readonly log = new Logger("Redis");
  /** Set on the first failed connection, cleared when Redis answers again. */
  private unreachable = false;

  constructor(config: AppConfig) {
    super(config.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      // Reconnect with backoff, capped at 5 s, forever: Redis coming back heals the API.
      retryStrategy: (attempt) => Math.min(attempt * 200, 5_000),
    });
    // Without a listener, ioredis prints every failed reconnect as an unhandled error.
    // One line when Redis becomes unreachable and one when it's back, not one per retry.
    this.on("error", (error: Error) => {
      if (this.unreachable) return;
      this.unreachable = true;
      this.log.warn(`Unreachable, retrying in the background: ${describeError(error)}`);
    });
    this.on("ready", () => {
      if (!this.unreachable) return;
      this.unreachable = false;
      this.log.log("Reachable again");
    });
  }

  /**
   * ★ Connected right now (CHECKLIST 16). Callers that can do without Redis (the response
   * cache, the rate limiter) check this and skip Redis while it's down, instead of
   * queueing a command that waits for the next reconnect attempt (up to 5 s each: with
   * Redis down, a page needing three commands took 10+ s). Never connected yet (lazy):
   * starts connecting and answers false, so the first request after boot just skips.
   */
  get isReady(): boolean {
    if (this.status === "wait") this.connect().catch(() => undefined);
    return this.status === "ready";
  }

  async onModuleDestroy(): Promise<void> {
    // Never connected (no command was sent): nothing to close.
    if (this.status === "wait") return;
    try {
      await this.quit();
    } catch {
      this.disconnect();
    }
  }
}
