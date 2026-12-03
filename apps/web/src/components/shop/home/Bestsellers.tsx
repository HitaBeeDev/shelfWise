import { T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";
import { routes } from "@/lib/routes";

import { BookGallery } from "./BookGallery";
import { assignTones } from "./gallery-tones";
import { loadBestsellers } from "./home-data";
import { ArrowLink } from "./SectionHead";

/** The Index shows the chart's top five: every rank visible at once on desktop. */
const TOP = 5;

/**
 * ★ N° 02, "The Bestseller Index": the shop's real ranking (copies sold over the last
 * 90 days, the catalog's sort), as the second chapter of the same publication.
 *
 * On the paper of the first screen, with its grid: a masthead row like "The Shelfwise
 * Edit" (section number, label, a rule, the way to the full list), then a two-line
 * heading set smaller than the hero's (the hero stays the loudest statement) beside the
 * note, on the hero's ~55 / 45 split. Below, the five books as the gallery's Index variant
 * (BookGallery `variant="index"`): number one opens first as the featured book, in its
 * deep colour; any other can be opened with a click, tap or the keyboard, and the ranks
 * never move. Each book's colour comes from its genre, like the Edit's.
 *
 * Height: the masthead and heading take what they need and the exhibition takes
 * `clamp(21rem, 100dvh − 21rem, 27rem)`, so with its top at the top of the window the
 * whole section (heading, all five covers, titles, prices and the purchase button) fits
 * typical laptop and desktop heights; shorter windows simply scroll.
 */
export async function Bestsellers({ lang }: { lang: Locale }) {
  const books = (await loadBestsellers(TOP)).slice(0, TOP);
  if (books.length === 0) return null;
  const t = getT(lang);
  const tones = assignTones(books.map((b) => b.genre.slug));

  return (
    <section
      aria-labelledby="bestsellers-title"
      className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:gap-6"
    >
      {/* Masthead row: number and label, the rule, the way to every bestseller. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <p data-scroll="fade" className="flex shrink-0 items-baseline gap-3">
          <span className="font-editorial text-base italic">Nº 02</span>
          <span aria-hidden>—</span>
          <span className="font-black tracking-[-0.01em] uppercase">
            <T k="home.index.kicker" />
          </span>
        </p>
        <span aria-hidden data-scroll="rule" className="hidden h-0.5 flex-1 bg-ink sm:block" />
        <ArrowLink href={`${routes.books()}?sort=bestselling`} size="sm">
          <T k="home.best.all" />
        </ArrowLink>
      </div>

      <header className="grid gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end lg:gap-x-[clamp(2rem,5vw,5rem)]">
        <h2
          id="bestsellers-title"
          className="text-[clamp(2.25rem,0.9rem+3.1vw,4.25rem)] leading-[0.88] tracking-[-0.04em]"
        >
          <span data-scroll="mask" className="block overflow-hidden">
            <span className="block font-black uppercase">
              <T k="home.best.line1" />
            </span>
          </span>
          <span data-scroll="mask" className="block overflow-hidden pr-[0.08em] pb-[0.12em]">
            <em className="block font-editorial text-[1.06em] font-normal tracking-[0.005em] italic">
              <T k="home.best.line2" />
              <span className="text-vermilion">.</span>
            </em>
          </span>
        </h2>
        <p
          data-scroll="fade"
          className="max-w-[36rem] text-[0.9375rem] leading-snug text-pretty lg:pb-2"
        >
          <T k="home.best.note" />
        </p>
      </header>

      <div className="min-w-0 lg:h-[clamp(21rem,calc(100dvh-21rem),27rem)]">
        <BookGallery
          variant="index"
          label={t("home.index.label")}
          picks={books.map((book, i) => ({ book, tone: tones[i]! }))}
        />
      </div>
    </section>
  );
}
