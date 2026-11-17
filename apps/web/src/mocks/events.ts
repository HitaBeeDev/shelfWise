import { type AdminSocketEventName, adminSocketEvents } from "@shelfwise/shared";
import type { z } from "zod";

type Payload<N extends AdminSocketEventName> = z.infer<(typeof adminSocketEvents)[N]>;
/**
 * Handlers call this after a state change, like the real API's AdminEvents. Nothing is
 * sent anywhere (the mock socket server is gone with `pnpm dev:mock`); the payload is
 * still validated, so a test whose mock builds a wrong event fails.
 */
export function emitAdminEvent<N extends AdminSocketEventName>(name: N, payload: Payload<N>) {
  adminSocketEvents[name].parse(payload);
}

/** Timers that never keep a test process alive. */
export function later(ms: number, fn: () => void) {
  const timer = setTimeout(fn, ms);
  (timer as { unref?: () => void }).unref?.();
}
