"use client";

import type { CSSProperties } from "react";

import { savedBooks } from "@/components/account/edition/edition-data";
import { RollingValue } from "@/components/account/edition/EditionMotion";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { useT } from "@/i18n/client";

const delay = (d: number) => ({ "--d": d }) as CSSProperties;

/**
 * ★ The wishlist's masthead, in the edition's voice but quieter and shorter than the
 * overview's: "THE READER'S EDITION / YOUR LIBRARY", then "FOR" in black grotesk and
 * "later" in Instrument Serif italic on the vermilion full stop (44px on phones, up to
 * 72px), and the line under it. On the right, the real number of saved books (each
 * edition once, across every list: the overview's count) in large regular numerals; a
 * dash while it loads or if it can't, never a made-up zero. Each group rises out of its
 * own mask (EditionMotion).
 */
export function WishlistMasthead() {
  const t = useT();
  const wishlist = useWishlist();
  const known = wishlist.query.isSuccess;
  const count = known ? savedBooks(wishlist.lists).length : null;

  return (
    <header className="grid gap-x-8 gap-y-2 pt-3 pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end md:pt-4 lg:pb-4">
      <div className="grid min-w-0 gap-1.5">
        <p data-ed-mask="" className="overflow-hidden text-sm">
          <span style={delay(0)} className="block font-black tracking-[-0.01em] uppercase">
            {t("wishPage.kicker")}
            <span aria-hidden className="px-2 font-normal text-ink-muted">
              /
            </span>
            {t("wishPage.kickerSection")}
          </span>
        </p>

        <h1 className="min-w-0 text-[clamp(2.75rem,1.5rem+3.6vw,4.5rem)] leading-[0.9] tracking-[-0.045em]">
          <span
            data-ed-mask=""
            className="-mt-[0.12em] inline-block overflow-hidden pt-[0.12em] align-bottom"
          >
            <span style={delay(1)} className="inline-block pr-[0.2em] font-black uppercase">
              {t("wishPage.for")}
            </span>
          </span>
          <span
            data-ed-mask=""
            // Room inside the mask for descenders and the italic overhang.
            className="inline-block overflow-hidden pr-[0.1em] pb-[0.12em] align-bottom"
          >
            <em
              style={delay(2)}
              className="inline-block font-editorial text-[1.08em] font-normal tracking-[0] italic"
            >
              {t("wishPage.later")}
              <span className="text-vermilion">.</span>
            </em>
          </span>
        </h1>

        <p data-ed-mask="" className="overflow-hidden">
          <span style={delay(3)} className="block text-base text-ink-muted sm:text-lg">
            {t("wishPage.tagline")}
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
          {t(count === 1 ? "wishPage.saved.one" : "wishPage.saved.other")}
        </span>
      </p>
    </header>
  );
}
