import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { markSeen } from "./mark-seen";
import { EVENT_NAMES } from "./order-feed.constants";
import type { AdminSocket, OrderFeedState } from "./order-feed.types";

export function forwardAdminEvents(
  socket: AdminSocket,
  state: OrderFeedState,
  onEvent: (event: AdminSocketEvent) => void,
) {
  for (const name of EVENT_NAMES) {
    socket.on(name, (raw: unknown) => {
      const parsed = adminSocketEvents[name].safeParse(raw);
      if (!parsed.success) {
        console.warn(`[order feed] dropped malformed "${name}" event`, parsed.error.issues);
        return;
      }
      markSeen(state, Date.parse(parsed.data.at));
      onEvent({ name, payload: parsed.data } as AdminSocketEvent);
    });
  }
}
