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

/** No cached response lives longer than this (keeps `noeviction` Redis from filling up). */
export const MAX_ENTRY_TTL_SECONDS = 3_600;
/**
 * Every tag set lives this long after its last write: longer than any entry it lists, so
 * a tag set can never expire before its keys and leave them out of an invalidation.
 */
export const TAG_SET_TTL_SECONDS = 86_400;

export interface CacheEntryOptions {
  ttlSeconds: number;
  /** CacheInvalidationService drops the entry when any of these is invalidated. */
  tags: readonly string[];
}

/** Key-sorted JSON without undefined fields, so equal objects always serialize the same. */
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
 * ★ A short fingerprint of a response schema, for cache keys (CHECKLIST 16): a deploy that
 * changes what a route returns starts on new keys, so the new code never reads an entry
 * in the old shape (which its response validation would turn into a 500); the old
 * entries just expire. Computed once at startup per route.
 */
export function schemaFingerprint(schema: z.ZodType): string {
  const json = JSON.stringify(z.toJSONSchema(schema, { io: "output", unrepresentable: "any" }));
  return createHash("sha256").update(json).digest("hex").slice(0, 10);
}

/** How often the counters are logged (and reset) while there is traffic. */
export const CACHE_STATS_INTERVAL_MS = 5 * 60_000;

/**
 * Which cached response a key belongs to, for the counters: `cache:v1:book:…` → `book`,
 * `search:v1:…` → `search`.
 */
export function keyFamily(key: string): string {
  const [first = "", , third = ""] = key.split(":");
  return first === "cache" ? third || "other" : first || "other";
}

export interface FamilyStats {
  hits: number;
  misses: number;
  /** Reads Redis couldn't answer (served from the database). */
  errors: number;
}

/** "book 120/8 (94% hits), books 40/12 (77%), …", busiest first; "" when nothing happened. */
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

/** `prefix` + SHA-256 of the value's stable JSON: one key per meaning, any field order. */
export const hashedKey = (prefix: string, value: unknown) =>
  prefix + createHash("sha256").update(stableJson(value)).digest("hex");

/**
 * ★ Cache-aside in Redis (CHECKLIST 16): read the cache, else load from the database and
 * store the result with a TTL and its invalidation tags. One place for the rules every
 * cached response follows:
 *
 * - every entry expires (≤ MAX_ENTRY_TTL_SECONDS; Redis runs `noeviction`);
 * - every entry is listed in the `cache:tag:{tag}` set of each of its tags, and those
 *   sets outlive their entries (TAG_SET_TTL_SECONDS), so CacheInvalidationService can
 *   always find and delete them after a write;
 * - Redis failing never fails a request: logged, then served from the database. While
 *   Redis is down (`isReady` false) reads and writes skip it without waiting.
 *
 * A read that raced a write can store the old value just after the write invalidated
 * it; the TTL bounds how long that lasts. Hence short TTLs where stock is shown.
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

  /**
   * ★ Hit/miss counters (CHECKLIST 16), per cached response, logged every 5 minutes when
   * there was traffic (one line, then reset) and once more on shutdown. Not in tests.
   */
  onModuleInit(): void {
    if (this.config?.env.NODE_ENV === "test") return;
    this.timer = setInterval(() => this.logStats(), CACHE_STATS_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
    this.logStats();
  }

  /** The counters since the last log line (tests, scripts). */
  snapshot(): ReadonlyMap<string, FamilyStats> {
    return new Map([...this.stats].map(([k, v]) => [k, { ...v }]));
  }

  /** Logs and resets the counters; silent when nothing was read. */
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
    // Redis down: straight to the database, counted as an error (the counter line shows
    // it; RedisService logs the outage once, not once per request).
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

  /**
   * The cached value, or `load()`'s, then cached. Errors from `load` (404s) aren't cached.
   * `tags` may depend on the loaded value (a book page's work, known after loading it).
   */
  async wrap<T>(
    key: string,
    options: {
      /** A number, or one chosen per value (a fallback answer kept briefly). */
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
