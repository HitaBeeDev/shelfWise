import type { Locale } from "../config/config.types";
import { dictionaries } from "./messages.constants";
import { MessageKey, Vars } from "./messages.types";

/** The string for `key` in `lang`, with `{name}` placeholders filled from `vars`. */
export function translate(lang: Locale, key: MessageKey, vars?: Vars): string {
  const text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
