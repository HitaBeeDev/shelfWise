import type { OrderFeedConnection } from "./order-feed.types";

/** "Back online" and "tab visible again" both reconnect straight away. */
export function listenForReconnectTriggers(
  browser: OrderFeedConnection["browser"],
  reconnect: () => void,
): () => void {
  const onVisible = () => {
    if (browser?.document.visibilityState === "visible") reconnect();
  };
  browser?.window.addEventListener("online", reconnect);
  browser?.document.addEventListener("visibilitychange", onVisible);
  return () => {
    browser?.window.removeEventListener("online", reconnect);
    browser?.document.removeEventListener("visibilitychange", onVisible);
  };
}
