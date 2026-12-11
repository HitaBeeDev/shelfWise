"use client";

import { SearchEye } from "@/components/shop/search/SearchEye";
import { useT } from "@/i18n/client/use-t";

interface OverlayHeaderProps {
  empty: boolean;
  results: unknown;
  onClose: () => void;
}

export function OverlayHeader({ empty, results, onClose }: OverlayHeaderProps) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3 border-b-2 border-ink py-1.5 pr-1.5 pl-3 text-xs font-bold uppercase">
      <span className="flex min-w-0 items-center gap-2.5">
        <SearchEye looking={!empty} results={results} />
        <span className="shrink-0">{t("search.overlay.curious")}</span>
        <span className="truncate font-semibold text-ink-muted normal-case">
          {empty ? t("search.overlay.unexpected") : t("search.overlay.books")}
        </span>
      </span>
      <button
        type="button"
        aria-label={t("search.overlay.close")}
        // Keeps focus in the box: the reader can go on typing.
        onMouseDown={(e) => {
          e.preventDefault();
          onClose();
        }}
        onClick={onClose}
        className="group/close flex items-center gap-2 px-1.5 py-1 font-semibold text-ink-muted transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
      >
        <kbd className="border border-current px-1 font-sans text-[0.625rem] leading-4">Esc</kbd>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-3.5 transition-[rotate] duration-150 group-hover/close:rotate-90"
        >
          <path
            d="M3.5 3.5l9 9M12.5 3.5l-9 9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      </button>
    </div>
  );
}
