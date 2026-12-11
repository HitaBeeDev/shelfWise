"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";

export function LibraryActions({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
  const t = useT();
  const row =
    "group/row flex items-center justify-between gap-4 border-b border-line py-3.5 text-left text-base text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink";
  return (
    <div className="grid content-start border-t border-ink">
      <p className="pt-3 pb-1 text-[0.6875rem] font-semibold tracking-[0.1em] text-ink-muted uppercase">
        {t("journal.makeItYours")}
      </p>
      <button type="button" onClick={onAdd} aria-haspopup="dialog" className={row}>
        {t("shelfView.addElsewhere")}
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-4 transition-[rotate] duration-(--motion-fast) ease-page group-hover/row:rotate-90"
        >
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <button type="button" onClick={onImport} aria-haspopup="dialog" className={row}>
        {t("shelfView.importExport")}
        <Arrow className="size-4 transition-[translate] duration-(--motion-fast) ease-page group-hover/row:translate-x-(--hover-nudge)" />
      </button>
    </div>
  );
}
