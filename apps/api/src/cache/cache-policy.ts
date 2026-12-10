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

export interface CacheLoadOptions<T> {
  ttlSeconds: number | ((value: T) => number);
  tags: readonly string[] | ((value: T) => readonly string[]);
}
