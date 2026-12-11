"use client";

import { useMemo } from "react";

import { type MessageKey, type Vars } from "../messages/messages.types";
import { translate } from "../messages/translate";
import { useLang } from "./use-lang";

/** `t("nav.books")`, `t("cart.items", { count: 3 })`. */
export function useT() {
  const lang = useLang();
  return useMemo(
    () =>
      (key: MessageKey, vars?: Vars): string =>
        translate(lang, key, vars),
    [lang],
  );
}
