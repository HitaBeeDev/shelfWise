import { getChannel } from "./get-channel";
import { refreshOnce } from "./refresh-once";
import { runExclusive } from "./run-exclusive";

export let inflight: Promise<string | null> | null = null;

/** Resolves to a fresh access token, or null when the user is signed out. Never throws. */
export function refreshAccessToken(): Promise<string | null> {
  getChannel(); // start listening before the first refresh, so broadcasts aren't missed
  inflight ??= runExclusive(refreshOnce).finally(() => {
    inflight = null;
  });
  return inflight;
}
