"use client";

import type { CSSProperties } from "react";

import { RollingValue } from "@/components/account/edition/EditionMotion";
import { useT } from "@/i18n/client";

import { useCircle } from "./use-circle";

const delay = (d: number) => ({ "--d": d }) as CSSProperties;

/**
 * ★ The circle's masthead, at the account pages' compact size: "THE READER'S EDITION /
 * THE WRITERS' CIRCLE", "BEHIND" in black grotesk and "the words" in Instrument Serif
 * italic on the vermilion stop, the line under it, and on the right how many authors
 * the reader follows (a dash until it is known; it rolls when it changes).
 */
export function FollowingMasthead() {
  const t = useT();
  const { list, items } = useCircle();
  const count = list.isSuccess ? items.length : null;

  return (
    <header className="grid gap-x-8 gap-y-2 pt-3 pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end md:pt-4 lg:pb-4">
      <div className="grid min-w-0 gap-1.5">
        <p data-ed-mask="" className="overflow-hidden text-sm">
          <span style={delay(0)} className="block font-black tracking-[-0.01em] uppercase">
            {t("wishPage.kicker")}
            <span aria-hidden className="px-2 font-normal text-ink-muted">
              /
            </span>
            {t("circle.kickerSection")}
          </span>
        </p>
        <h1 className="min-w-0 text-[clamp(2.75rem,1.5rem+3.6vw,4.5rem)] leading-[0.9] tracking-[-0.045em]">
          <span
            data-ed-mask=""
            className="-mt-[0.12em] inline-block overflow-hidden pt-[0.12em] align-bottom"
          >
            <span style={delay(1)} className="inline-block pr-[0.2em] font-black uppercase">
              {t("circle.behind")}
            </span>
          </span>
          <span
            data-ed-mask=""
            className="inline-block overflow-hidden pr-[0.1em] pb-[0.12em] align-bottom"
          >
            <em
              style={delay(2)}
              className="inline-block font-editorial text-[1.08em] font-normal tracking-[0] italic"
            >
              {t("circle.words")}
              <span className="text-vermilion">.</span>
            </em>
          </span>
        </h1>
        <p data-ed-mask="" className="overflow-hidden">
          <span style={delay(3)} className="block text-base text-ink-muted sm:text-lg">
            {t("circle.tagline")}
          </span>
        </p>
      </div>
      <p
        data-ed-mask=""
        className="flex items-baseline gap-3 overflow-hidden sm:flex-col sm:items-end sm:gap-1"
      >
        <span style={delay(3)} className="block">
          <RollingValue
            value={count === null ? "–" : String(count)}
            label={count === null ? "" : String(count)}
            className="text-[clamp(1.75rem,1.4rem+1vw,2.5rem)] leading-[0.95] font-normal tracking-[-0.04em] tabular-nums"
          />
        </span>
        <span style={delay(4)} className="block text-xs text-ink-muted sm:text-sm">
          {t(count === 1 ? "circle.followed.one" : "circle.followed.other")}
        </span>
      </p>
    </header>
  );
}
