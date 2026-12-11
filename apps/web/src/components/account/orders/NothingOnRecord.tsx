"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { Link } from "@/i18n/client/Link";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

export function NothingOnRecord() {
  const t = useT();
  return (
    <div data-wl-in="" className="grid gap-3 pt-4 lg:pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-2">
        <h2 className="text-[0.6875rem] font-semibold tracking-[0.1em] uppercase">
          {t("archive.history")}
        </h2>
      </div>
      <section
        aria-labelledby="archive-empty-title"
        className="grid content-center justify-items-start gap-4 bg-ink/[0.06] p-6 sm:p-8 lg:min-h-[14.5rem] lg:px-10"
      >
        <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-ink-muted uppercase">
          {t("archive.empty.kicker")}
        </p>
        <h3
          id="archive-empty-title"
          className="text-[clamp(2rem,1.5rem+1.6vw,3rem)] leading-[0.92] tracking-[-0.045em]"
        >
          <span className="font-black uppercase">{t("archive.empty.line1")}</span>{" "}
          <em className="font-editorial text-[1.08em] font-normal tracking-[0] italic">
            {t("archive.empty.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h3>
        <p className="text-base text-ink-muted">{t("archive.empty.text")}</p>
        <Link
          href={routes.books()}
          className="group/go inline-flex h-11 items-center gap-3 bg-ink px-5 text-xs font-semibold tracking-[0.08em] text-paper uppercase transition-[background-color] duration-(--motion-fast) hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {t("archive.explore")}
          <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/go:translate-x-(--hover-nudge)" />
        </Link>
      </section>
      <p className="text-[0.6875rem] tracking-[0.06em] text-ink-muted uppercase">
        {t("archive.demo")}
      </p>
    </div>
  );
}
