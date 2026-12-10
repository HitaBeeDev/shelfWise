import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
  Optional,
} from "@nestjs/common";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "../redis/redis.service.js";
import { redisTagKey } from "./cache-invalidation.service.js";
import {
  type CacheEntryOptions,
  type CacheLoadOptions,
  MAX_ENTRY_TTL_SECONDS,
  TAG_SET_TTL_SECONDS,
} from "./cache-policy.js";
import { CACHE_STATS_INTERVAL_MS, CacheStats, type FamilyStats } from "./cache-stats.js";

// A read racing invalidation can repopulate stale data until its TTL expires.
@Injectable()
export class ResponseCache implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger("ResponseCache");
  private readonly stats = new CacheStats();
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly redis: RedisService,
    @Optional() private readonly config?: AppConfig,
  ) {}

  onModuleInit(): void {
    if (this.config?.env.NODE_ENV === "test") return;
    this.timer = setInterval(() => this.logStats(), CACHE_STATS_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
    this.logStats();
  }

  snapshot(): ReadonlyMap<string, FamilyStats> {
    return this.stats.snapshot();
  }

  logStats(): void {
    const line = this.stats.drain();
    if (line) this.log.log(`Cache reads (hits/misses): ${line}`);
  }

  async get<T>(key: string): Promise<T | null> {
    // Counted as an error; RedisService logs the outage once, not per request.
    if (!this.redis.isReady) {
      this.stats.count(key, "errors");
      this.stats.count(key, "misses");
      return null;
    }
    try {
      const raw = await this.redis.get(key);
      this.stats.count(key, raw === null ? "misses" : "hits");
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch (error) {
      this.stats.count(key, "errors");
      this.stats.count(key, "misses");
      this.log.warn(`Read failed for ${key}, serving uncached: ${describeError(error as Error)}`);
      return null;
    }
  }

  async set(key: string, value: unknown, { ttlSeconds, tags }: CacheEntryOptions): Promise<void> {
    if (ttlSeconds <= 0 || ttlSeconds > MAX_ENTRY_TTL_SECONDS) {
      throw new Error(`Cache TTL ${ttlSeconds}s for ${key}: must be 1..${MAX_ENTRY_TTL_SECONDS}`);
    }
    if (!this.redis.isReady) return;
    try {
      const tx = this.redis.multi().set(key, JSON.stringify(value), "EX", ttlSeconds);
      for (const tag of tags) {
        tx.sadd(redisTagKey(tag), key).expire(redisTagKey(tag), TAG_SET_TTL_SECONDS);
      }
      await tx.exec();
    } catch (error) {
      this.log.warn(`Write failed for ${key}: ${describeError(error as Error)}`);
    }
  }

  /** Errors from `load` aren't cached. `tags` may depend on the loaded value. */
  async wrap<T>(key: string, options: CacheLoadOptions<T>, load: () => Promise<T>): Promise<T> {
    const hit = await this.get<T>(key);
    if (hit !== null) return hit;
    const value = await load();
    const tags = typeof options.tags === "function" ? options.tags(value) : options.tags;
    const ttlSeconds =
      typeof options.ttlSeconds === "function" ? options.ttlSeconds(value) : options.ttlSeconds;
    await this.set(key, value, { ttlSeconds, tags });
    return value;
  }
}
