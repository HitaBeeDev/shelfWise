"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

/** 7.6:1 contrast, the same in both themes. */
const FIELD = "bg-[#909dec] text-[#171714]";

export function EmptyCollection({ isDefault }: { isDefault: boolean }) {
  const t = useT();

  return (
    <section
      aria-labelledby="wl-empty-title"
      className={`${FIELD} grid content-between gap-8 p-6 sm:p-8 lg:min-h-[17.5rem] lg:px-10`}
    >
      <p className="text-xs font-semibold tracking-[0.1em] uppercase">
        {t("wishPage.empty.kicker")}
      </p>
      <div className="grid max-w-2xl gap-4">
        <h2
          id="wl-empty-title"
          className="text-[clamp(2.25rem,1.5rem+2.4vw,3.5rem)] leading-[0.88] tracking-[-0.045em]"
        >
          <span className="block font-black uppercase">{t("wishPage.empty.line1")}</span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("wishPage.empty.line2")}
            <span className="text-[#dc412c]">.</span>
          </em>
        </h2>
        <p className="max-w-md text-base leading-snug">
          {t("wishPage.empty.text")}
          {!isDefault && <span className="block pt-1 opacity-80">{t("wishPage.empty.other")}</span>}
        </p>
        <Link
          href={routes.books()}
          className="group/go mt-1 inline-flex h-11 items-center gap-3 justify-self-start bg-[#171714] px-5 text-xs font-semibold tracking-[0.08em] text-[#f3f0e7] uppercase transition-[background-color] duration-(--motion-fast) ease-page hover:bg-[#2b2b27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171714]"
        >
          {t("wishPage.empty.explore")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
        </Link>
      </div>
    </section>
  );
}
