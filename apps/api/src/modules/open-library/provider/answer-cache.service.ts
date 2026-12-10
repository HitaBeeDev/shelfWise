import { Injectable, Logger } from "@nestjs/common";

import { RedisService } from "../../../redis/redis.service.js";
import { REFRESH_LOCK_SECONDS, STALE_LIMIT_SECONDS } from "./cache-policy.js";

type Ttl<T> = number | ((value: T) => number);

/** Derived Open Library answers in Redis, a few KB each, never raw responses. */
@Injectable()
export class OpenLibraryAnswerCache {
  private readonly log = new Logger("OpenLibraryProvider");
  private readonly pending = new Map<string, Promise<unknown>>();

  constructor(private readonly redis: RedisService) {}

  /**
   * Stale-while-revalidate. A value is fresh for `ttl` seconds; after that it is still
   * answered at once while one background load replaces it (one per key across every
   * instance: a short Redis lock), until STALE_LIMIT_SECONDS, when it expires. So only a
   * page nobody asked for in a week makes a shopper wait for Open Library. A failed
   * refresh keeps the old value. Concurrent calls for one key share one load. Redis down
   * or a bad entry: load and answer anyway (the rate limiter still protects Open Library).
   */
  async cached<T>(key: string, ttl: Ttl<T>, load: () => Promise<T>): Promise<T> {
    const running = this.pending.get(key) as Promise<T> | undefined;
    if (running) return running;
    const task = (async () => {
      const hit = await this.read<T>(key);
      if (hit) {
        if (Date.now() < hit.freshUntil) return hit.value;
        this.refreshInBackground(key, ttl, load);
        return hit.value;
      }
      return this.loadAndStore(key, ttl, load);
    })().finally(() => this.pending.delete(key));
    this.pending.set(key, task);
    return task;
  }

  private async read<T>(key: string): Promise<{ value: T; freshUntil: number } | null> {
    if (!this.redis.isReady) return null;
    const raw = await this.redis.get(key).catch(() => null);
    if (raw === null) return null;
    try {
      const entry = JSON.parse(raw) as { v: T; f: number };
      return typeof entry.f === "number" ? { value: entry.v, freshUntil: entry.f } : null;
    } catch {
      return null; // reload
    }
  }

  private async loadAndStore<T>(key: string, ttl: Ttl<T>, load: () => Promise<T>): Promise<T> {
    const value = await load();
    if (this.redis.isReady) {
      const fresh = typeof ttl === "function" ? ttl(value) : ttl;
      const entry = JSON.stringify({ v: value, f: Date.now() + fresh * 1_000 });
      await this.redis
        .set(key, entry, "EX", Math.max(fresh, STALE_LIMIT_SECONDS))
        .catch(() => undefined);
    }
    return value;
  }

  /** One refresh per stale key across instances; failures leave the stale value. */
  private refreshInBackground<T>(key: string, ttl: Ttl<T>, load: () => Promise<T>): void {
    void (async () => {
      const locked = await this.redis
        .set(`${key}:refreshing`, "1", "EX", REFRESH_LOCK_SECONDS, "NX")
        .catch(() => null);
      if (locked !== "OK") return;
      try {
        await this.loadAndStore(key, ttl, load);
      } catch (error) {
        this.log.warn(`Kept a stale entry, refresh failed: ${String(error)}`);
      }
    })();
  }
}
