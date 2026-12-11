import type { TrackingEventKind } from "@shelfwise/shared";

import { STEPS } from "./TrackingProgress.constants";

/**
 * A delay is still in transit; a missed delivery is still out for delivery.
 */
export function progressOf(status: TrackingEventKind): { step: number; problem: boolean } {
  switch (status) {
    case "DELAYED":
      return { step: STEPS.indexOf("IN_TRANSIT"), problem: true };
    case "FAILED_ATTEMPT":
      return { step: STEPS.indexOf("OUT_FOR_DELIVERY"), problem: true };
    default:
      return { step: STEPS.indexOf(status), problem: false };
  }
}
