"use client";

import { useT } from "@/i18n/client/use-t";

export function CirclePanel() {
  const t = useT();
  return (
    <section
      aria-labelledby="circle-panel-title"
      className="grid content-between gap-8 self-start bg-[#202940] p-6 text-[#f3f0e7] sm:p-8"
    >
      <div className="grid gap-4">
        <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-lime uppercase">
          {t("circle.panel.kicker")}
        </p>
        <h2
          id="circle-panel-title"
          className="text-[clamp(2.25rem,1.6rem+2vw,3.25rem)] leading-[0.88] tracking-[-0.045em]"
        >
          <span className="block font-black uppercase">{t("circle.panel.line1")}</span>
          <em className="block pb-[0.1em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
            {t("circle.panel.line2")}
            <span className="text-vermilion">.</span>
          </em>
        </h2>
        <p className="max-w-xs text-base leading-snug text-[#f3f0e7]/85">
          {t("circle.panel.text")}
        </p>
      </div>
      <p className="border-t border-[#f3f0e7]/20 pt-4 text-xs leading-relaxed text-[#f3f0e7]/70">
        {t("circle.email")}
      </p>
    </section>
  );
}
