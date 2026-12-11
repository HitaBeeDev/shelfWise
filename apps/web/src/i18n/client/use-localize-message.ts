"use client";

import { useMemo } from "react";

import { localizeMessage } from "../errors/localize-message";
import { useLang } from "./use-lang";

/**
 * Messages that arrive in English (the API's errors, the shared form validation) in the
 * page's language, when the dictionary knows them; otherwise unchanged.
 */
export function useLocalizeMessage() {
  const lang = useLang();
  return useMemo(() => (message: string) => localizeMessage(lang, message), [lang]);
}
