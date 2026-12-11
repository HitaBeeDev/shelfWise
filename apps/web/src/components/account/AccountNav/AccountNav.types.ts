"use client";

import type { MessageKey } from "@/i18n/messages/messages.types";

export interface NavLink {
  href: string;
  label: MessageKey;
}
