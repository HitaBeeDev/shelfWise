import { Injectable, Logger } from "@nestjs/common";
import { type Places, type PlacesQuery, postalCodeLooksValid } from "@shelfwise/shared";

import { MAX_ENTRY_TTL_SECONDS, ResponseCache } from "../../cache/response-cache.js";
import { PlacesSource } from "./places.source.js";

/** Redis keeps nothing longer than an hour (`noeviction`), so that's the shared cache. */
export const PLACES_TTL_SECONDS = MAX_ENTRY_TTL_SECONDS;
/**
 * Postal codes hardly change, so each API instance also remembers answers for a day, in
 * memory and bounded (the oldest go first): the service sees a busy code a few times a day.
 */
export const PLACES_MEMORY_MS = 24 * 60 * 60 * 1000;
export const PLACES_MEMORY_MAX = 5_000;

/**
 * ★ Postal code ↔ town for checkout (CHECKLIST 25.7). A code that can't exist (wrong
 * format for the country) isn't looked up. Answers, also "no such code", are kept in
 * memory for a day and in Redis for an hour; a failed lookup isn't (`known: false`, try
 * again next time). Never an error for
 * the shopper: the suggestions are a help, checkout works without them.
 */
@Injectable()
export class PlacesService {
  private readonly log = new Logger("Places");
  /** Insertion-ordered, so the first key is the oldest. */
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
