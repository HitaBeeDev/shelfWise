import { Suspense } from "react";

import { Link, T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { formatters } from "@/i18n/format";
import { EXAMPLE_LABELS, EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";

import { loadCatalogLine } from "./home-data";
import { HomeSearch } from "./HomeSearch";

async function InStock({ lang }: { lang: Locale }) {
  const line = await loadCatalogLine().catch(() => null);
  if (line === null) return null;
  const number = formatters(lang).number;
  return line.kind === "live" ? (
    <T k="home.statement.liveBooks" vars={{ count: number(line.atLeast) }} />
  ) : (
    <T k="home.statement.inStock" vars={{ count: number(line.count) }} />
  );
}

/**
 * ★ The statement that opens the page, an asymmetric two-part spread: a heavy grotesk
 * "READ" over an italic serif "differently." (a touch larger and more open than READ, so
 * the two lines read as one wide block) on ~55% of the width, kept to two lines so the
 * books below are in the first screen; on the other ~45%, aligned to its baseline, the shop in one line, the live stock count, the search and three real
 * example searches as words. No ornament between them: the open space is the pause
 * between the statement and the question. Each headline line rises out of its own mask,
 * the full stop lands last (HomeMotion). Short windows tighten the column's gaps first.
 */
export function HomeStatement({ lang }: { lang: Locale }) {
  const examples = EXAMPLE_PROMPTS.filter((p) => p.lang === lang);
  return (
    <section
      aria-labelledby="home-title"
      className="grid gap-6 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end lg:gap-x-[clamp(2rem,5vw,5rem)]"
    >
      <div>
        {/* Sized by width and by height: on a short laptop screen it gives way to the
            gallery (13.5% of the viewport height at most) instead of pushing it below. */}
        <h1
          id="home-title"
          className="shrink-0 text-[min(var(--text-display),13.5dvh)] leading-[0.86] tracking-[-0.04em]"
        >
          <span className="block overflow-hidden">
            <span data-line="1" className="block font-black uppercase">
              <T k="home.statement.line1" />
            </span>
          </span>
          {/* Pulled up under READ and nudged right, so the italic's slant lines up
              optically with the upright capitals above it. */}
          {/* The mask leaves room below for the descenders and to the right for the
              italic's overhang and the full stop, so the final type is never clipped. */}
          <span className="-mt-[0.05em] block overflow-hidden pr-[0.08em] pb-[0.12em] pl-[0.04em]">
            <em
              data-line="2"
              className="block font-editorial text-[1.06em] font-normal tracking-[0.005em] italic"
            >
              <T k="home.statement.line2" />
              <span data-dot className="inline-block origin-[50%_80%] text-vermilion">
                .
              </span>
            </em>
          </span>
        </h1>
      </div>

      <div className="grid max-w-[36rem] gap-3.5 lg:pb-[0.35rem] [@media(max-height:820px)]:lg:gap-2.5">
        <div
          data-fade
          className="flex items-baseline justify-between gap-4 border-t-2 border-ink pt-2.5 text-sm"
        >
          <p className="font-semibold uppercase">
            <T k="home.statement.kicker" />
          </p>
          <p className="text-ink-muted tabular-nums">
            <Suspense fallback={null}>
              <InStock lang={lang} />
            </Suspense>
          </p>
        </div>
        <p id="hero-lead" data-fade className="text-[0.9375rem] leading-snug text-pretty">
          <T k="home.statement.lead" />
        </p>
        <HomeSearch />
        <p data-fade className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="text-ink-muted">
            <T k="home.try" />
          </span>
          {examples.map(({ q }) => (
            <Link
              key={q}
              href={routes.search(q)}
              lang={lang}
              className="group/try inline-flex items-baseline gap-1 rounded-xs underline decoration-ink/25 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-vermilion focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {EXAMPLE_LABELS[q] ?? q}
            </Link>
          ))}
        </p>
      </div>
    </section>
  );
}
