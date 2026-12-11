import { useMemo, useSyncExternalStore } from "react";

import { noopSubscribe } from "@/lib/noop-subscribe";

import { snapshotKey } from "./checkout-handoff.constants";
import { OrderSnapshot } from "./checkout-handoff.types";
import { parseOrderSnapshot } from "./parse-order-snapshot";

/**
 * The snapshot as a hook: null on the server and in the first client render (so they
 * match), then the stored value. The raw string is the snapshot, so it stays stable.
 */
export function useOrderSnapshot(orderNumber: string): OrderSnapshot | null {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return sessionStorage.getItem(snapshotKey(orderNumber));
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => parseOrderSnapshot(raw), [raw]);
}
