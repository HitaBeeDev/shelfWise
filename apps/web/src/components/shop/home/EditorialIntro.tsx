"use client";

import { SearchBar } from "@/components/shop/SearchBar";
import { Link, T, useLang, useT } from "@/i18n/client";
import { EXAMPLE_LABELS, EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";

/** The id the header watches: once this box scrolls away, the header shows its own search. */
export const HERO_SEARCH_ID = "hero-search";

/** Shown in turn while the box is idle: the kind of thing people can type. */
const PLACEHOLDERS = {
  en: [
    "A haunting mystery set in a small town…",
    "Something like Donna Tartt…",
    "A short, funny novel for a weekend…",
  ],
  de: [
    "Ein spannender Krimi unter 12 Euro…",
    "Etwas wie Der Name der Rose…",
    "Ein kurzer Roman fürs Wochenende…",
  ],
} as const;

/**
 * ★ The home page's introduction: a typographic composition across the whole grid. The
 * headline is set very large in two lines, the second indented to the grid's fifth
 * column and set in forest italic; each line rises out of its own mask (HomeMotion).
 * Under it, on the same columns: the lead on the left, the search and three real example
 * searches on the right, aligned with the second line.
 */
export function EditorialIntro() {
  const t = useT();
  const lang = useLang();
  const examples = EXAMPLE_PROMPTS.filter((p) => p.lang === lang);

  return (
    <section aria-labelledby="home-title" className="grid gap-10 lg:gap-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-3 text-sm">
        <p data-fade className="font-medium text-ink">
          <T k="home.intro.kicker" />
        </p>
        <p data-fade className="text-ink-muted">
          <T k="home.intro.meta" />
        </p>
      </div>

      <h1
        id="home-title"
        className="font-display text-display font-normal tracking-[-0.02em] text-ink"
      >
        {/* Each line in its own mask: the words rise into place, never fade. */}
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-line="1" className="block">
            <T k="home.intro.title" />
          </span>
        </span>{" "}
        <span className="block overflow-hidden pb-[0.1em] lg:pl-[calc(33.333%+0.5rem)]">
          <em data-line="2" className="block text-accent italic">
            <T k="home.intro.titleEmphasis" />
          </em>
        </span>
      </h1>

      <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-5">
        <p
          id="hero-lead"
          data-fade
          className="max-w-sm text-[1.0625rem] leading-relaxed text-pretty text-ink-muted lg:col-span-4"
        >
          <T k="home.intro.lead" />
        </p>
        <div id={HERO_SEARCH_ID} data-fade className="relative z-20 grid gap-4 lg:col-span-8">
          <SearchBar
            variant="editorial"
            submitLabel={t("search.findBooks")}
            rotatingPlaceholders={PLACEHOLDERS[lang]}
            describedBy="hero-lead"
          />
          <p className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm">
            <span className="text-ink-muted">{t("home.try")}</span>
            {examples.map(({ q }) => (
              <Link
                key={q}
                href={routes.search(q)}
                lang={lang}
                className="group/try rounded-xs text-ink underline decoration-line-strong underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {EXAMPLE_LABELS[q] ?? q}
              </Link>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
