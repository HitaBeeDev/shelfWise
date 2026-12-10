import { Injectable, Logger } from "@nestjs/common";
import { type Places, type PlacesQuery, postalCodeLooksValid } from "@shelfwise/shared";

import { MAX_ENTRY_TTL_SECONDS } from "../../cache/cache-policy.js";
import { ResponseCache } from "../../cache/response-cache.js";
import { PlacesSource } from "./places.source.js";

export const PLACES_TTL_SECONDS = MAX_ENTRY_TTL_SECONDS;
/**
 * Postal codes hardly change, so each instance also keeps answers in a bounded in-memory
 * cache for a day.
 */
export const PLACES_MEMORY_MS = 24 * 60 * 60 * 1000;
export const PLACES_MEMORY_MAX = 5_000;

/**
 * Never an error for the shopper: checkout works without suggestions. Failed lookups
 * aren't cached; "no such code" answers are.
 */
@Injectable()
export class PlacesService {
  private readonly log = new Logger("Places");
  private readonly memory = new Map<string, { at: number; value: Places }>();

  constructor(
    private readonly source: PlacesSource,
    private readonly cache: ResponseCache,
  ) {}

  async lookup({ country, postalCode }: PlacesQuery): Promise<Places> {
    const code = postalCode.trim();
    if (!postalCodeLooksValid(country, code)) return { known: false, cities: [] };
    const key = `places:v1:${country}:${code}`;
    const remembered = this.memory.get(key);
    if (remembered && Date.now() - remembered.at < PLACES_MEMORY_MS) return remembered.value;
    try {
      const value = await this.cache.wrap(
        key,
        { ttlSeconds: PLACES_TTL_SECONDS, tags: [] },
        async () => {
          const cities = await this.source.townsFor(country, code);
          if (cities === null) throw new LookupFailed();
          return { known: true, cities };
        },
      );
      this.remember(key, value);
      return value;
    } catch (error) {
      if (!(error instanceof LookupFailed)) throw error;
      this.log.warn(`Postal code lookup unavailable (${country})`);
      return { known: false, cities: [] };
    }
  }

  private remember(key: string, value: Places): void {
    this.memory.delete(key);
    this.memory.set(key, { at: Date.now(), value });
    if (this.memory.size > PLACES_MEMORY_MAX) {
      this.memory.delete(this.memory.keys().next().value!);
    }
  }
}

class LookupFailed extends Error {}
