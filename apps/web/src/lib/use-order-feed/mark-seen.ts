import type { OrderFeedState } from "./order-feed.types";

export function markSeen(state: OrderFeedState, ms: number) {
  if (Number.isFinite(ms) && ms > state.lastSeen) state.lastSeen = ms;
}
