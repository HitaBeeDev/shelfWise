"use client";

import type { Language } from "@shelfwise/shared";
import type { ReactNode } from "react";

import { useBookLanguage } from "@/lib/book-language";

/**
 * Shows the content for the header's EN / DE choice. Both are rendered on the server (so
 * the page stays static and switching is instant); the other one is only `hidden`, which
 * also keeps its lazy cover images from loading.
 */
export function ByBookLanguage({ children }: { children: Record<Language, ReactNode> }) {
  const current = useBookLanguage();
  return (
    <>
      {(Object.keys(children) as Language[]).map((language) => (
        <div key={language} hidden={language !== current}>
          {children[language]}
        </div>
      ))}
    </>
  );
}
