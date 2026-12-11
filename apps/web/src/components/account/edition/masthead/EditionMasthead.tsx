"use client";

import { useLang } from "@/i18n/client/use-lang";
import { useT } from "@/i18n/client/use-t";
import { INTL_LOCALE } from "@/i18n/config/config.constants";

import { delayStyle } from "../motion/delayStyle";
import { MastheadGreeting } from "./MastheadGreeting";

export function EditionMasthead() {
  const t = useT();
  const lang = useLang();
  const today = new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <header className="grid gap-3 pt-5 pb-4 md:pt-6 lg:pb-5">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <p data-ed-mask="" className="overflow-hidden">
          <span style={delayStyle(0)} className="block font-black tracking-[-0.01em] uppercase">
            {t("edition.kicker")}
          </span>
        </p>
        <p data-ed-mask="" className="overflow-hidden text-right">
          <span
            style={delayStyle(1)}
            className="block font-editorial text-base text-ink-muted italic"
          >
            {today}
          </span>
        </p>
      </div>

      <MastheadGreeting />

      <p data-ed-mask="" className="overflow-hidden">
        <span style={delayStyle(3)} className="block text-lead text-ink-muted">
          {t("edition.tagline")}
        </span>
      </p>
    </header>
  );
}
