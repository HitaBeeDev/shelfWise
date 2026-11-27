"use client";

import { withdrawalNote } from "@/content/withdrawal";
import { useLang } from "@/i18n/client";

/** "14 days to change your mind…" in the page's language (content/withdrawal). */
export function WithdrawalNote() {
  return <>{withdrawalNote(useLang())}</>;
}
