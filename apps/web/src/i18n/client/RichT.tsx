"use client";

import { type ReactElement } from "react";

import { type MessageKey, type Vars } from "../messages/messages.types";
import { useRich } from "./use-rich";

/**
 * `useRich` for server components: `<RichT k="…" tags={{ link: <Link href="/x" /> }} />`.
 * Tags are elements, not functions, so they cross the server/client boundary.
 */
export function RichT({
  k,
  tags,
  vars,
}: {
  k: MessageKey;
  tags: Record<string, ReactElement>;
  vars?: Vars;
}) {
  return <>{useRich()(k, tags, vars)}</>;
}
