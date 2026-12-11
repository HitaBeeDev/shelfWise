import { T } from "@/i18n/client/T";
import type { Locale } from "@/i18n/config/config.types";
import { getT } from "@/i18n/messages/get-t";
import { routes } from "@/lib/routes";

import { BookGallery } from "./BookGallery/BookGallery";
import { assignTones } from "./gallery-tones/assign-tones";
import { loadBestsellers } from "./home-data/load-bestsellers";
import { ArrowLink } from "./SectionHead/ArrowLink";

const TOP = 5;

/**
 * The shop's real ranking: copies sold over the last 90 days. The exhibition's height is
 * clamped so the whole section fits typical laptop and desktop heights.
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
