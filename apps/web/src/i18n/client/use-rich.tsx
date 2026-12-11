"use client";

import { type ReactNode, useMemo } from "react";

import { type MessageKey, type Vars } from "../messages/messages.types";
import { type RichTags, richText } from "../messages/rich-text";
import { translate } from "../messages/translate";
import { useLang } from "./use-lang";

/**
 * A translated string with markup: `rich("book.notify.signIn", { link: <Link href=… /> })`
 * turns "<link>Sign in</link> and we'll…" into the element with "Sign in" inside.
 */
export function useRich() {
  const lang = useLang();
  return useMemo(
    () =>
      (key: MessageKey, tags: RichTags, vars?: Vars): ReactNode =>
        richText(translate(lang, key, vars), tags),
    [lang],
  );
}
