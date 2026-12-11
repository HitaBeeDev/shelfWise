"use client";

import { type ReactElement } from "react";

import type { MessageKey, Vars } from "@/i18n/messages/messages.types";

export interface Option {
  label: MessageKey | { msg: MessageKey; vars: Vars } | ReactElement;
  /** URL params this option sets; `undefined` clears them. */
  params: Record<string, string | undefined>;
}
