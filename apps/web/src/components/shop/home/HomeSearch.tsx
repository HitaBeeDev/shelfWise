"use client";

import { SearchBar } from "@/components/shop/SearchBar/SearchBar";
import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

const PLACEHOLDERS = {
  en: [
    "A haunting mystery in a small town…",
    "Something like Donna Tartt…",
    "A short, funny novel…",
  ],
  de: ["Ein spannender Krimi unter 12 Euro…", "Etwas wie Der Name der Rose…", "Ein kurzer Roman…"],
} as const;

/**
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
