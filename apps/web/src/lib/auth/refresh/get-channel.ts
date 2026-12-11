import { setSession } from "../session-store";
import { AuthMessage } from "./refresh.types";

export const CHANNEL_NAME = "shelfwise:auth";

export let channel: BroadcastChannel | null = null;

export function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === "undefined") return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<AuthMessage>) => {
      if (event.data.type === "refreshed") setSession(event.data.session);
      else setSession(null);
    };
  }
  return channel;
}
