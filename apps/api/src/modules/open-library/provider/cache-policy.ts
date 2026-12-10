import { createHash } from "node:crypto";

/*
 * Open Library asks clients to cache, and its records change slowly. We cache derived
 * books, a few KB a page, not raw responses.
 */
export const SEARCH_TTL_SECONDS = 6 * 3_600;
export const ISBN_TTL_SECONDS = 24 * 3_600;
export const MISS_TTL_SECONDS = 3_600;
export const WORK_TTL_SECONDS = 7 * 24 * 3_600;
export const EDITIONS_TTL_SECONDS = 24 * 3_600;
/**
 * Stale entries are served and refreshed in the background until then. They must expire
 * because Redis runs `noeviction`.
 */
export const STALE_LIMIT_SECONDS = 7 * 24 * 3_600;
export const REFRESH_LOCK_SECONDS = 60;

export const KEY = "openlibrary:v2";
export const hash = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);
