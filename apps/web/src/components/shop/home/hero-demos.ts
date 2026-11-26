import type { Language, SearchChip } from "@shelfwise/shared";

import { EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { getSearchShowcase } from "@/lib/server-api";

/** How many matches the hero shows per search. */
export const HERO_DEMO_BOOKS = 3;

export interface HeroDemoBook {
  id: string;
  slug: string;
  title: string;
  authorNames: string;
  coverId: number | null;
  coverUrl: string | null;
  genreSlug: string;
  priceCents: number;
  stock: number;
  matchReasons: string[];
}

export interface HeroDemo {
  q: string;
  lang: Language;
  chips: SearchChip[];
  total: number;
  books: HeroDemoBook[];
}

/**
 * ★ The hero's searches: the measured example prompts (each in search-eval/queries.json),
 * each run for real through the API and cached for hours (getSearchShowcase). Only what the
 * hero draws goes to the browser. A search that fails is left out rather than failing the
 * hero; the section's error boundary takes over only when every one fails.
 */
export async function heroDemos(): Promise<Record<Language, HeroDemo[]>> {
  const settled = await Promise.allSettled(
    EXAMPLE_PROMPTS.map(async ({ q, lang }): Promise<HeroDemo> => {
      const result = await getSearchShowcase(q);
      return {
        q,
        lang,
        chips: result.interpreted.chips,
        total: result.pageInfo.totalItems,
        books: result.items.slice(0, HERO_DEMO_BOOKS).map((b) => ({
          id: b.id,
          slug: b.slug,
          title: b.title,
          authorNames: b.authorNames,
          coverId: b.coverId,
          coverUrl: b.coverUrl,
          genreSlug: b.genre.slug,
          priceCents: b.priceCents,
          stock: b.stock,
          matchReasons: b.matchReasons,
        })),
      };
    }),
  );
  const demos = settled
    .filter((s): s is PromiseFulfilledResult<HeroDemo> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((d) => d.books.length > 0);
  if (demos.length === 0) throw new Error("No hero search could be loaded");
  return {
    en: demos.filter((d) => d.lang === "en"),
    de: demos.filter((d) => d.lang === "de"),
  };
}
