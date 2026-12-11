"use client";

import type { MessageKey } from "@/i18n/messages/messages.types";

export interface Tone {
  /** Fixed: the same in the dark theme. */
  bg: string;
  fg: string;
  statement: string;
  heavy: MessageKey;
  italic: MessageKey[];
  line: MessageKey;
}
