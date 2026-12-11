"use client";

import { useT } from "@/i18n/client/use-t";

import { Arrow } from "../home/Arrow";

export function BackToTopButton() {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }}
      className="group/top grid content-start justify-items-start gap-2 self-start rounded-xs text-[0.6875rem] font-bold tracking-[0.14em] text-lime uppercase transition-[scale] duration-(--motion-instant) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:scale-[0.97] sm:justify-items-center"
    >
      <span className="grid size-12 place-items-center rounded-full border-2 border-lime transition-[background-color,color] duration-(--motion-hover) ease-page group-hover/top:bg-lime group-hover/top:text-[#171714] group-focus-visible/top:bg-lime group-focus-visible/top:text-[#171714]">
        <Arrow
          direction="up"
          className="size-4 transition-[translate] duration-(--motion-hover) ease-page group-hover/top:-translate-y-1"
        />
      </span>
      {t("footer.top")}
    </button>
  );
}
