"use client";

import { useT } from "@/i18n/client/use-t";
import { clearRecentSearches } from "@/lib/recent-searches/clear-recent-searches";
import { cn } from "@/lib/utils";

import { GROUP_TITLES } from "./SearchBar.constants";

interface SuggestionGroupTitleProps {
  kind: keyof typeof GROUP_TITLES;
  first: boolean;
  onCleared: () => void;
}

export function SuggestionGroupTitle({ kind, first, onCleared }: SuggestionGroupTitleProps) {
  const t = useT();
  return (
    <li
      role="presentation"
      className={cn(
        "flex items-center justify-between px-3 pt-2 pb-1 text-xs font-medium text-ink-muted",
        !first && "mt-1 border-t border-line",
      )}
    >
      <span>{t(GROUP_TITLES[kind])}</span>
      {kind === "recent" && (
        <button
          type="button"
          // mousedown + preventDefault: keeps focus in the box, so the list stays open.
          onMouseDown={(e) => {
            e.preventDefault();
            clearRecentSearches();
            onCleared();
          }}
          onClick={() => clearRecentSearches()}
          className="rounded-sm px-1 font-normal hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
        >
          {t("search.clearRecent")}
        </button>
      )}
    </li>
  );
}
