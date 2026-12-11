import type { Locale } from "../config/config.types";
import { EXACT_MESSAGES } from "./exact-messages";
import { MESSAGE_PATTERNS } from "./message-patterns";

/** The message in `lang`: German when known, otherwise as it came. */
export function localizeMessage(lang: Locale, message: string): string {
  if (lang === "en") return message;
  const exact = EXACT_MESSAGES[message];
  if (exact) return exact;
  for (const [pattern, render] of MESSAGE_PATTERNS) {
    const match = pattern.exec(message);
    if (match) return render(...match.slice(1));
  }
  return message;
}
