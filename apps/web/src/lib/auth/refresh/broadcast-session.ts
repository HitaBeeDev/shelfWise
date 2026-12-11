import { type AuthResponse } from "@shelfwise/shared";

import { getChannel } from "./get-channel";
import { AuthMessage } from "./refresh.types";

/** Tell other tabs about a sign-in, refresh or sign-out that happened in this tab. */
export function broadcastSession(session: AuthResponse | null) {
  const message: AuthMessage = session ? { type: "refreshed", session } : { type: "signed-out" };
  getChannel()?.postMessage(message);
}
