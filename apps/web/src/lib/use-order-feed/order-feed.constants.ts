import { type AdminSocketEventName, adminSocketEvents } from "@shelfwise/shared";

/**
 * Backoff has jitter so a server restart isn't hit by every admin tab at once. `since`
 * overlaps on purpose: applying an event twice is harmless, missing one isn't.
 */
export const BACKOFF = { initialMs: 1000, maxMs: 30_000, jitter: 0.5 } as const;
/** Covers clock skew between server event times and this browser's clock. */
export const CATCH_UP_OVERLAP_MS = 60_000;

export const EVENT_NAMES = Object.keys(adminSocketEvents) as AdminSocketEventName[];
