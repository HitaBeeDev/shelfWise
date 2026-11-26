import { Suspense } from "react";

import { SearchBar } from "@/components/shop/SearchBar";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { cn } from "@/lib/utils";

import { heroDemos } from "./hero-demos";
import { HeroDemo } from "./HeroDemo";

async function LiveDemo() {
  return <HeroDemo demos={await heroDemos()} />;
}

/** The demo panel's shape while its searches load: no layout shift when it arrives. */
function LiveDemoSkeleton() {
  return (
    <div
      aria-hidden
      data-theme="dark"
      className="grid min-h-[36rem] content-start gap-5 rounded-lg bg-surface p-6 shadow-glow"
    >
      <div className="h-3 w-40 rounded-xs bg-surface-sunken" />
      <div className="h-8 w-4/5 rounded-xs bg-surface-sunken" />
      <div className="flex gap-2">
        <div className="h-6 w-20 rounded-full bg-surface-sunken" />
        <div className="h-6 w-24 rounded-full bg-surface-sunken" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4">
          <div className="aspect-[2/3] w-12 rounded-xs bg-surface-sunken" />
          <div className="grid flex-1 content-center gap-2">
            <div className="h-3.5 w-2/3 rounded-xs bg-surface-sunken" />
            <div className="h-3 w-1/3 rounded-xs bg-surface-sunken" />
          </div>
        </div>
      ))}
    </div>
  );
}

const PROMISES = [
  "Real books, real stock",
  "Your price and language limits, always kept",
  "Every match explained",
] as const;

/** Entrance for the hero's words: a short rise, one after another. */
const rise =
  "transition-[opacity,translate] duration-(--motion-hero) ease-emphasis starting:translate-y-3 starting:opacity-0";

/**
 * ★ The home page hero. It shows the product working instead of describing it: the words
 * and the search box are static (instant, work without JavaScript), and the panel beside
 * them plays real searches from this shop (HeroDemo), streamed in on its own.
 */
export function SearchHero() {
  return (
    <section aria-labelledby="hero-title" className="relative border-b border-line">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-10 pb-12 sm:px-6 lg:grid-cols-[minmax(0,11fr)_minmax(0,10fr)] lg:gap-16 lg:pt-16 lg:pb-20">
        <div className="grid content-center gap-6">
          <p
            className={cn(
              "flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-discovery uppercase",
              rise,
            )}
          >
            <span aria-hidden className="h-px w-8 bg-discovery" />
            Books found by meaning
          </p>

          <h1
            id="hero-title"
            className={cn(
              "font-serif text-[2.9rem] leading-[0.98] tracking-tight text-balance sm:text-6xl xl:text-[5.25rem]",
              rise,
            )}
            style={{ transitionDelay: "60ms" }}
          >
            Tell us the{" "}
            <span className="relative isolate inline-block whitespace-nowrap">
              {/* A highlighter stroke that draws itself in behind the word. */}
              <span
                aria-hidden
                className="absolute inset-x-[-0.06em] bottom-[0.06em] -z-10 h-[0.38em] origin-left -rotate-1 rounded-[0.08em] bg-discovery-soft transition-transform delay-500 duration-(--motion-hero) ease-emphasis starting:scale-x-0"
              />
              <em className="font-serif italic">feeling</em>
            </span>
            .<br />
            We&apos;ll find the book.
          </h1>

          <p
            className={cn("max-w-[36rem] text-lg text-pretty text-ink-muted", rise)}
            style={{ transitionDelay: "120ms" }}
          >
            Describe a mood, a setting, a character or a budget, in English or German. Shelfwise
            reads what you mean, keeps to your hard limits, and shows why every book matched.
          </p>

          <div className={rise} style={{ transitionDelay: "180ms" }}>
            <SearchBar variant="hero" className="max-w-[38rem]" />
          </div>

          <ul
            className={cn("flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted", rise)}
            style={{ transitionDelay: "240ms" }}
          >
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-2">
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 text-discovery">
                  <path
                    d="M3 8.5l3 3 7-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <SectionErrorBoundary title="Couldn't load the example searches">
          <Suspense fallback={<LiveDemoSkeleton />}>
            <LiveDemo />
          </Suspense>
        </SectionErrorBoundary>
      </div>
    </section>
  );
}
