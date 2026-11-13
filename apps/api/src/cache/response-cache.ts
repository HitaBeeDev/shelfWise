import { createHash } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";
import { z } from "zod";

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
 * - Redis failing never fails a request: logged, then served from the database.
 *
 * A read that raced a write can store the old value just after the write invalidated
 * it; the TTL bounds how long that lasts. Hence short TTLs where stock is shown.
 */
@Injectable()
export class ResponseCache {
  private readonly log = new Logger("ResponseCache");

  constructor(private readonly redis: RedisService) {}

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redis.get(key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch (error) {
      this.log.warn(`Read failed for ${key}, serving uncached: ${describeError(error as Error)}`);
      return null;
    }
  }

  async set(key: string, value: unknown, { ttlSeconds, tags }: CacheEntryOptions): Promise<void> {
    if (ttlSeconds <= 0 || ttlSeconds > MAX_ENTRY_TTL_SECONDS) {
      throw new Error(`Cache TTL ${ttlSeconds}s for ${key}: must be 1..${MAX_ENTRY_TTL_SECONDS}`);
    }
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
    options: { ttlSeconds: number; tags: readonly string[] | ((value: T) => readonly string[]) },
    load: () => Promise<T>,
  ): Promise<T> {
    const hit = await this.get<T>(key);
    if (hit !== null) return hit;
    const value = await load();
    const tags = typeof options.tags === "function" ? options.tags(value) : options.tags;
    await this.set(key, value, { ttlSeconds: options.ttlSeconds, tags });
    return value;
  }
}
