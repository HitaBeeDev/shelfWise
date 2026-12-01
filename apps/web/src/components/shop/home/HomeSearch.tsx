"use client";

import { SearchBar } from "@/components/shop/SearchBar";
import { useLang, useT } from "@/i18n/client";

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

/** Shown in turn while the box is idle: the kind of thing people can type. */
const PLACEHOLDERS = {
  en: [
    "A haunting mystery in a small town…",
    "Something like Donna Tartt…",
    "A short, funny novel…",
  ],
  de: ["Ein spannender Krimi unter 12 Euro…", "Etwas wie Der Name der Rose…", "Ein kurzer Roman…"],
} as const;

/**
 * The home page's search: compact at rest (a black rule under the words), the rule turns
 * cobalt and the suggestions open with real covers once you type. Same search as
 * everywhere: titles, authors, ISBNs and plain descriptions.
 */
export function HomeSearch() {
  const t = useT();
  const lang = useLang();
  return (
    <div id={HERO_SEARCH_ID} data-reveal="search" className="relative z-20">
      <SearchBar
        variant="editorial"
        submitLabel={t("search.findBooks")}
        rotatingPlaceholders={PLACEHOLDERS[lang]}
        describedBy="hero-lead"
      />
    </div>
  );
}
