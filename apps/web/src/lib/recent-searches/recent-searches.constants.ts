/**
 * They never leave the browser. Every storage access is guarded, since storage can be
 * blocked.
 */
export const RECENT_SEARCHES_MAX = 5;

/** Same-tab listeners: the `storage` event only fires in other tabs. */
export const listeners = new Set<() => void>();
