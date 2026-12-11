"use client";

import { useT } from "@/i18n/client/use-t";

export function JournalHeading({ empty }: { empty: boolean }) {
  const t = useT();
  return (
    <h2
      id="ed-journal-title"
      className="text-[clamp(2rem,1.5rem+1.5vw,2.75rem)] leading-[0.9] tracking-[-0.04em]"
    >
      {empty ? (
        <em className="block font-editorial text-[clamp(1.875rem,1.5rem+1.1vw,2.5rem)] font-normal tracking-[-0.01em] text-balance italic">
          {t("edition.journal.beginning")}
          <span className="text-vermilion">.</span>
        </em>
      ) : (
        <>
          <span className="block font-black uppercase">{t("edition.journal.line1")}</span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("edition.journal.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </>
      )}
    </h2>
  );
}
