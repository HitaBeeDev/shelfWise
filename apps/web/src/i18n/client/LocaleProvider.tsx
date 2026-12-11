"use client";

import { type ReactNode } from "react";

import { type Locale } from "../config/config.types";
import { LocaleContext } from "./client.constants";

/**
 * Both dictionaries ship in the client bundle, so no page carries its strings in its
 * payload and cached server output stays shared between the languages.
 */
export function LocaleProvider({ lang, children }: { lang: Locale; children: ReactNode }) {
  return <LocaleContext value={lang}>{children}</LocaleContext>;
}
