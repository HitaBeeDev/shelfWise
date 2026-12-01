import type { Language } from "@shelfwise/shared";

import { getSearchShowcase } from "@/lib/server-api";

import { type Mood, MoodPicker } from "./MoodPicker";
import { toShowcaseBook } from "./showcase";

/**
 * The moods. Each is a real search backed by a genre the query parser knows (checked
 * against the catalog: every one returns books of that genre, so no mood leads somewhere
 * unrelated). With DE chosen, the same search asks for German books.
 */
const MOODS = [
  { key: "dark", q: "a dark gothic mystery" },
  { key: "escape", q: "fantasy" },
  { key: "think", q: "literary fiction" },
  { key: "past", q: "historical fiction" },
  { key: "edge", q: "psychological thriller" },
  { key: "heart", q: "romance" },
] as const;

/** Books shown per mood. */
const BOOKS_PER_MOOD = 4;

const hasCover = (b: { coverId: number | null; coverUrl: string | null }) =>
  b.coverId !== null || b.coverUrl !== null;

/**
 * ★ "Discover your next read": every mood's search runs on the server (cached), so
 * switching moods in the browser is instant, with no request and no page reload. A mood
 * whose search fails or finds nothing is left out.
 */
export async function MoodDiscovery({ language }: { language: Language }) {
  const settled = await Promise.allSettled(
    MOODS.map(async ({ key, q }): Promise<Mood> => {
      const query = language === "de" ? `${q} in German` : q;
      const result = await getSearchShowcase(query);
      return {
        key,
        q: query,
        total: result.pageInfo.totalItems,
        books: [...result.items.filter(hasCover), ...result.items.filter((b) => !hasCover(b))]
          .slice(0, BOOKS_PER_MOOD)
          .map(toShowcaseBook),
      };
    }),
  );
  const moods = settled
    .filter((s): s is PromiseFulfilledResult<Mood> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((m) => m.books.length > 0);
  if (moods.length === 0) return null;
  return <MoodPicker moods={moods} />;
}
