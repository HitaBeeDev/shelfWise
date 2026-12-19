import { type AdminSocketEventName, adminSocketEvents } from "@shelfwise/shared";
import type { z } from "zod";

type Payload<N extends AdminSocketEventName> = z.infer<(typeof adminSocketEvents)[N]>;
/**
 * Handlers call this after a state change, like the real API's AdminEvents. Nothing is
 * sent anywhere (the admin feed polls); the payload is
 * still validated, so a test whose mock builds a wrong event fails.
 */
export function emitAdminEvent<N extends AdminSocketEventName>(name: N, payload: Payload<N>) {
  adminSocketEvents[name].parse(payload);
}

/** How a delayed change is applied; the browser demo also saves it (mocks/browser.ts). */
let apply = (change: () => void): unknown => change();
export function onLater(wrapper: (change: () => void) => Promise<void>) {
  apply = wrapper;
}

/**
 * Timers that never keep a test process alive. `fn` looks its records up again: another
 * tab may have replaced the store meanwhile.
 */
export function later(ms: number, fn: () => void) {
  const timer = setTimeout(() => void apply(fn), ms);
  (timer as { unref?: () => void }).unref?.();
}
