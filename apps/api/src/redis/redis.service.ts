import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";

import { AppConfig } from "../config/config.module.js";

/**
 * Never the URL, which holds the password. `localhost` tries IPv6 and IPv4 and fails with
 * an AggregateError whose own message is empty, so its first cause is used.
 */
export function describeError(error: Error): string {
  const cause =
    error instanceof AggregateError && error.errors[0] instanceof Error ? error.errors[0] : error;
  const code = (cause as NodeJS.ErrnoException).code;
  return code ?? (cause.message || cause.name);
}

/**
 * For request-time commands. BullMQ opens its own connections because it needs
 * `maxRetriesPerRequest: null`. Connects lazily like PrismaService, and a command fails
 * after one retry instead of hanging while Redis is down.
 */
@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  private readonly log = new Logger("Redis");
  private unreachable = false;

  constructor(config: AppConfig) {
    super(config.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt) => Math.min(attempt * 200, 5_000),
    });
    // Without a listener ioredis prints every failed reconnect. Log the outage once instead.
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
   * Callers that can do without Redis check this rather than queue a command behind the
   * next reconnect attempt (with Redis down, a page needing three commands took 10+ s).
   * Before the first connection it starts connecting and answers false.
   */
  get isReady(): boolean {
    if (this.status === "wait") this.connect().catch(() => undefined);
    return this.status === "ready";
  }

  async onModuleDestroy(): Promise<void> {
    if (this.status === "wait") return;
    try {
      await this.quit();
    } catch {
      this.disconnect();
    }
  }
}
