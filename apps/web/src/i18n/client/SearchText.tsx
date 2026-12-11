"use client";

import { useSearchText } from "./use-search-text";

/** `useSearchText` for server components. */
export function SearchText({ text }: { text: string }) {
  return <>{useSearchText()(text)}</>;
}
