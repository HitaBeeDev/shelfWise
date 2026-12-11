"use client";

import { type MessageKey, type Vars } from "../messages/messages.types";
import { useT } from "./use-t";

/**
 * Renders on the client side of the boundary, so a cached server component stays the
 * same for both languages.
 */
export function T({ k, vars }: { k: MessageKey; vars?: Vars }) {
  const t = useT();
  return <>{t(k, vars)}</>;
}
