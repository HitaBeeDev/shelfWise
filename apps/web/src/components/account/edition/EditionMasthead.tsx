"use client";

import type { CSSProperties } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { useLang, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** The first word of the account's name, or nothing (the headline then says "reader"). */
export function firstName(name: string | null | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0];
  return first ? first : null;
}

/**
 * Long names step down so the headline keeps its shape: the italic name is the
 * statement, but it should never push "HELLO," off its line or run past the column.
 */
export function nameScale(name: string): string {
  if (name.length > 18) return "text-[0.58em]";
  if (name.length > 11) return "text-[0.78em]";
  return "text-[1.06em]";
}

const delay = (d: number) => ({ "--d": d }) as CSSProperties;

/**
 * ★ The edition's masthead: the name of the publication on a rule, today's date in the
 * italic serif, and the headline set as type alone: "HELLO," in black grotesk and the
 * reader's first name in Instrument Serif italic, ending on the vermilion full stop.
 * Each group rises out of its own mask, 60ms apart. 48px on phones, up to 100px on wide
 * screens, capped by the window's height so short laptops still see the shelf.
 */
export function EditionMasthead() {
  const { user } = useUser();
  const t = useT();
  const lang = useLang();
  const name = firstName(user?.name);
  const today = new Intl.DateTimeFormat(INTL_LOCALE[lang], {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <header className="grid gap-4 pt-8 pb-6 md:pt-10 lg:pb-7">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <p data-ed-mask="" className="overflow-hidden">
          <span style={delay(0)} className="block font-black tracking-[-0.01em] uppercase">
            {t("edition.kicker")}
          </span>
        </p>
        <p data-ed-mask="" className="overflow-hidden text-right">
          <span style={delay(1)} className="block font-editorial text-base text-ink-muted italic">
            {today}
          </span>
        </p>
      </div>

      <h1 className="min-w-0 text-[min(clamp(3rem,1.1rem+5.6vw,6.25rem),13dvh)] leading-[0.9] tracking-[-0.045em]">
        <span
          data-ed-mask=""
          className="-mt-[0.12em] inline-block overflow-hidden pt-[0.12em] align-bottom"
        >
          <span style={delay(1)} className="inline-block pr-[0.18em] font-black uppercase">
            {t("edition.hello")}
          </span>
        </span>
        <span
          data-ed-mask=""
          // Room inside the mask for descenders and the italic overhang.
          className="inline-block max-w-full overflow-hidden pr-[0.1em] pb-[0.12em] align-bottom"
        >
          <em
            style={delay(2)}
            className={cn(
              "inline-block max-w-full font-editorial font-normal tracking-[0] [overflow-wrap:anywhere] italic",
              nameScale(name ?? t("edition.reader")),
            )}
          >
            {name ?? t("edition.reader")}
            <span className="text-vermilion">.</span>
          </em>
        </span>
      </h1>

      <p data-ed-mask="" className="overflow-hidden">
        <span style={delay(3)} className="block text-lead text-ink-muted">
          {t("edition.tagline")}
        </span>
      </p>
    </header>
  );
}
