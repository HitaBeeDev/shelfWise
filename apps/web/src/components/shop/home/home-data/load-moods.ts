import type { Language, ProductSummary } from "@shelfwise/shared";

import { getSearchShowcase } from "@/lib/server-api/get-search-showcase";

import { distinct } from "./distinct";

export type MoodKey = "think" | "night" | "heart" | "elsewhere" | "challenge" | "past";

export interface Mood {
  key: MoodKey;
  /** As run: German pages add "in German". */
  q: string;
  total: number;
  books: ProductSummary[];
}

/**
 * Each search's results are of one genre (checked against the catalog), so no mood leads
 * somewhere unrelated.
 */
export const MOODS: { key: MoodKey; q: string }[] = [
  { key: "think", q: "literary fiction" },
  { key: "night", q: "psychological thriller" },
  { key: "heart", q: "romance" },
  { key: "elsewhere", q: "fantasy" },
  { key: "challenge", q: "science" },
  { key: "past", q: "historical fiction" },
];

/** Run on the server, so switching moods is instant. */
export async function loadMoods(language: Language): Promise<Mood[]> {
  const settled = await Promise.allSettled(
    MOODS.map(async ({ key, q }): Promise<Mood> => {
      const query = language === "de" ? `${q} in German` : q;
      const result = await getSearchShowcase(query);
      return {
        key,
        q: query,
        total: result.pageInfo.totalItems,
        books: distinct(result.items).slice(0, 3),
      };
    }),
  );
  return settled
    .filter((s): s is PromiseFulfilledResult<Mood> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((m) => m.books.length >= 3);
}
