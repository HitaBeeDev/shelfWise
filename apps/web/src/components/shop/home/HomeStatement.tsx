import { Suspense } from "react";

import { Link, T } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { EXAMPLE_LABELS, EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";

import { CuriousEye } from "./CuriousEye";
import { loadInStockCount } from "./home-data";
import { HomeSearch } from "./HomeSearch";

async function InStock() {
  const count = await loadInStockCount().catch(() => null);
  if (count === null) return null;
  return <T k="home.statement.inStock" vars={{ count }} />;
}

/**
 * ★ The statement that opens the page: a heavy grotesk "READ" over an italic serif
 * "differently.", set on eight columns and kept to two lines, so the books below are
 * in the first screen. Beside it, on the last four columns and aligned to its baseline:
 * the shop in one line, the live stock count, a compact search and three real example
 * searches as words, not chips. Each headline line rises out of its own mask (HomeMotion).
 */
export function HomeStatement({ lang }: { lang: Locale }) {
  const examples = EXAMPLE_PROMPTS.filter((p) => p.lang === lang);
  return (
    <section
      aria-labelledby="home-title"
      className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-5"
    >
      {/* The headline and the emblem share the first seven or eight columns: the seal
          stands in the open space between "differently." and the search, at the height
          of the headline, so it bridges the two without adding a line to the hero. */}
      <div className="flex items-center gap-8 lg:col-span-7 xl:col-span-8">
        {/* Sized by width and by height: on a short laptop screen it gives way to the
            gallery (13.5% of the viewport height at most) instead of pushing it below. */}
        <h1
          id="home-title"
          className="shrink-0 text-[min(var(--text-display),13.5dvh)] leading-[0.86] tracking-[-0.045em]"
        >
          <span className="block overflow-hidden">
            <span data-line="1" className="block font-black uppercase">
              <T k="home.statement.line1" />
            </span>
          </span>
          {/* Pulled up under READ and nudged right, so the italic's slant lines up
              optically with the upright capitals above it. */}
          <span className="-mt-[0.05em] block overflow-hidden pb-[0.1em] pl-[0.04em]">
            <em
              data-line="2"
              className="block font-editorial font-normal tracking-[-0.02em] italic"
            >
              <T k="home.statement.line2" />
              <span className="text-vermilion">.</span>
            </em>
          </span>
        </h1>
        <div className="hidden min-w-0 flex-1 justify-center lg:flex">
          <CuriousEye className="w-[min(10rem,17dvh)] [@media(max-height:680px)]:hidden" />
        </div>
      </div>

      <div className="grid gap-3.5 lg:col-span-5 lg:pb-[0.35rem] xl:col-span-4">
        <div
          data-fade
          className="flex items-baseline justify-between gap-4 border-t-2 border-ink pt-2.5 text-sm"
        >
          <p className="font-semibold uppercase">
            <T k="home.statement.kicker" />
          </p>
          <p className="text-ink-muted tabular-nums">
            <Suspense fallback={null}>
              <InStock />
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
