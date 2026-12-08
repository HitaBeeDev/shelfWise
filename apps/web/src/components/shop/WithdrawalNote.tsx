"use client";

import { withdrawalNote } from "@/content/withdrawal";
import { useLang } from "@/i18n/client";

export function WithdrawalNote() {
  return <>{withdrawalNote(useLang())}</>;
}
