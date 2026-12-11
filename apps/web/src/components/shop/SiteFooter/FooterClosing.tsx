"use client";

import { useT } from "@/i18n/client/use-t";

export function FooterClosing() {
  const t = useT();
  return (
    <div className="grid content-start gap-4">
      <p
        data-scroll="fade"
        className="text-[0.6875rem] font-bold tracking-[0.14em] text-lime uppercase"
      >
        {t("footer.closing")}
      </p>
      <p className="text-[clamp(2.25rem,1.4rem+2.2vw,3.25rem)] leading-[0.88] tracking-[-0.04em]">
        <span data-scroll="mask" className="block overflow-hidden">
          <span className="block font-black uppercase">{t("footer.line1")}</span>
        </span>
        <span
          data-scroll="mask"
          data-scroll-delay={70}
          className="block overflow-hidden pr-[0.08em] pb-[0.14em]"
        >
          <em className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic">
            {t("footer.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </span>
      </p>
      <p data-scroll="fade" data-scroll-delay={140} className="max-w-md text-pretty text-ink-muted">
        {t("footer.tagline")}
      </p>
    </div>
  );
}
