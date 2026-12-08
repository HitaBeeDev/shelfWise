import { createHash } from "node:crypto";

import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
  Optional,
} from "@nestjs/common";
import { z } from "zod";

import { AppConfig } from "../config/config.module.js";
import { describeError, RedisService } from "../redis/redis.service.js";
import { redisTagKey } from "./cache-invalidation.service.js";

/** Keeps a `noeviction` Redis from filling up. */
export const MAX_ENTRY_TTL_SECONDS = 3_600;
/**
 * Longer than any entry lives, so a tag set never expires before its keys and leaves them
 * out of an invalidation.
 */
export const TAG_SET_TTL_SECONDS = 86_400;

export interface CacheEntryOptions {
  ttlSeconds: number;
  tags: readonly string[];
}

/** Key-sorted, so equal objects always serialize the same. */
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Part of cache keys: a deploy that changes a response shape starts on new keys, so new
 * code never reads an old-shape entry (response validation would turn it into a 500).
 */
export function schemaFingerprint(schema: z.ZodType): string {
  const json = JSON.stringify(z.toJSONSchema(schema, { io: "output", unrepresentable: "any" }));
  return createHash("sha256").update(json).digest("hex").slice(0, 10);
}

export const CACHE_STATS_INTERVAL_MS = 5 * 60_000;

/**
 * `cache:v1:book:…` → `book`, `search:v1:…` → `search`.
 */
export function keyFamily(key: string): string {
  const [first = "", , third = ""] = key.split(":");
  return first === "cache" ? third || "other" : first || "other";
}

export interface FamilyStats {
  hits: number;
  misses: number;
  /** Served from the database because Redis couldn't answer. */
  errors: number;
}

/** "book 120/8 (94% hits), books 40/12 (77%), …", busiest first. */
export function formatStats(stats: ReadonlyMap<string, FamilyStats>): string {
  return [...stats]
    .sort(([, a], [, b]) => b.hits + b.misses - (a.hits + a.misses))
    .map(([family, s]) => {
      const reads = s.hits + s.misses;
      const rate = reads === 0 ? 0 : Math.round((s.hits / reads) * 100);
      return `${family} ${s.hits}/${s.misses} (${rate}% hits${s.errors ? `, ${s.errors} errors` : ""})`;
    })
    .join(", ");
}

export const hashedKey = (prefix: string, value: unknown) =>
  prefix + createHash("sha256").update(stableJson(value)).digest("hex");

/**
 * Cache-aside in Redis. Every entry expires (Redis runs `noeviction`) and is listed in its
 * tags' sets so invalidation can find it. A Redis failure never fails a request: it's
 * served from the database, and while Redis is down it's skipped without waiting.
 *
 * A read that races a write can store the old value just after the invalidation; only the
 * TTL bounds that, hence short TTLs wherever stock is shown.
 */
@Injectable()
export class ResponseCache implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger("ResponseCache");
  private stats = new Map<string, FamilyStats>();
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly redis: RedisService,
    @Optional() private readonly config?: AppConfig,
  ) {}

  /** Logs hit/miss counters every 5 minutes when there was traffic, and on shutdown. */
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
    return new Map([...this.stats].map(([k, v]) => [k, { ...v }]));
  }

  logStats(): void {
    const line = formatStats(this.stats);
    this.stats = new Map();
    if (line) this.log.log(`Cache reads (hits/misses): ${line}`);
  }

  private count(key: string, outcome: keyof FamilyStats): void {
    const family = keyFamily(key);
    const entry = this.stats.get(family) ?? { hits: 0, misses: 0, errors: 0 };
    entry[outcome]++;
    this.stats.set(family, entry);
  }

  async get<T>(key: string): Promise<T | null> {
    // Counted as an error; RedisService logs the outage once, not per request.
    if (!this.redis.isReady) {
      this.count(key, "errors");
      this.count(key, "misses");
      return null;
    }
    try {
      const raw = await this.redis.get(key);
      this.count(key, raw === null ? "misses" : "hits");
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch (error) {
      this.count(key, "errors");
      this.count(key, "misses");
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
  async wrap<T>(
    key: string,
    options: {
      /** Per value, e.g. to keep a fallback answer only briefly. */
      ttlSeconds: number | ((value: T) => number);
      tags: readonly string[] | ((value: T) => readonly string[]);
    },
    load: () => Promise<T>,
  ): Promise<T> {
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
