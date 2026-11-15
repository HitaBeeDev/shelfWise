import { type AdminSocketEventName, adminSocketEvents } from "@shelfwise/shared";
import type { z } from "zod";

type Payload<N extends AdminSocketEventName> = z.infer<(typeof adminSocketEvents)[N]>;
type Listener = (name: AdminSocketEventName, payload: unknown) => void;

const listeners = new Set<Listener>();

/** Handlers call this after a state change; the mock socket server forwards it to admins. */
export function emitAdminEvent<N extends AdminSocketEventName>(name: N, payload: Payload<N>) {
  // Validate and strip like the real gateway (AdminEvents): a bad payload is a mock bug,
  // not a UI bug, and the UI only ever sees the schema's fields.
  const parsed = adminSocketEvents[name].parse(payload) as Payload<N>;
  for (const listener of listeners) listener(name, parsed);
}

export function onAdminEvent(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Timers that never keep a test process (or the dev server's shutdown) alive. */
export function later(ms: number, fn: () => void) {
  const timer = setTimeout(fn, ms);
  (timer as { unref?: () => void }).unref?.();
}
