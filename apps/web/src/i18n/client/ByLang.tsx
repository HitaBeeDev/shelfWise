"use client";

import { type ReactNode } from "react";

import { useLang } from "./use-lang";

/**
 * Long-form content written out once per language (legal pages): both versions are
 * rendered on the server, the page's language picks one.
 */
export function ByLang({ en, de }: { en: ReactNode; de: ReactNode }) {
  return <>{useLang() === "de" ? de : en}</>;
}
