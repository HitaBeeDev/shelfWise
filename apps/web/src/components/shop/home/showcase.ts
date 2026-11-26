import {
  COLLECTION_SHELF_SIZE,
  type Language,
  type ProductSummary,
  type SearchChip,
} from "@shelfwise/shared";

import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { routes } from "@/lib/routes";
import { getCollections, getSearchShowcase } from "@/lib/server-api";

import { homeBooks } from "./home-books";

/** Only what the homepage draws goes to the browser. */
export interface ShowcaseBook {
  id: string;
  slug: string;
  title: string;
  authorNames: string;
  coverId: number | null;
  coverUrl: string | null;
  genreSlug: string;
  priceCents: number;
  stock: number;
  /** From the search ranking ("mystery", "under €12"); empty for curated books. */
  matchReasons: string[];
}

export interface ExampleSearch {
  q: string;
  lang: Language;
  /** The short chip text; the query itself is what runs. */
  label: string;
  chips: SearchChip[];
  total: number;
  books: ShowcaseBook[];
}

export interface CuratedPicks {
  title: string;
  href: string;
  books: ShowcaseBook[];
}

/** Short chip labels for the measured example prompts (lib/example-prompts.ts). */
const LABELS: Record<string, string> = {
  "a cozy mystery set in winter under €15": "Cozy winter mysteries under €15",
  "a short book for a train ride": "Short reads for a train ride",
  "something like The Hobbit but for adults": "Like The Hobbit, for adults",
  "ein spannender Krimi unter 12 Euro": "Spannende Krimis unter 12 €",
  "Bücher wie Der Name der Rose": "Wie „Der Name der Rose“",
  "griechische Mythen neu erzählt für Erwachsene": "Griechische Mythen, neu erzählt",
};

/** Books in the hero's composition. */
export const HERO_COVERS = 5;

const hasCover = (b: { coverId: number | null; coverUrl: string | null }) =>
  b.coverId !== null || b.coverUrl !== null;

/** Covers first, so the composition is all real artwork when the catalog has it. */
const coversFirst = <T extends { coverId: number | null; coverUrl: string | null }>(books: T[]) => [
  ...books.filter(hasCover),
  ...books.filter((b) => !hasCover(b)),
];

export function toShowcaseBook(b: ProductSummary & { matchReasons?: string[] }): ShowcaseBook {
  return {
    id: b.id,
    slug: b.slug,
    title: b.title,
    authorNames: b.authorNames,
    coverId: b.coverId,
    coverUrl: b.coverUrl,
    genreSlug: b.genre.slug,
    priceCents: b.priceCents,
    stock: b.stock,
    matchReasons: b.matchReasons ?? [],
  };
}

/**
 * ★ The example searches, run for real through the API (cached for hours). Each one is a
 * measured query (search-eval/queries.json), so every book shown satisfies its hard
 * limits: the same contract as the results page. A search that fails or finds nothing is
 * left out rather than failing the page.
 */
export async function exampleSearches(): Promise<Record<Language, ExampleSearch[]>> {
  const settled = await Promise.allSettled(
    EXAMPLE_PROMPTS.map(async ({ q, lang }): Promise<ExampleSearch> => {
      const result = await getSearchShowcase(q);
      return {
        q,
        lang,
        label: LABELS[q] ?? q,
        chips: result.interpreted.chips,
        total: result.pageInfo.totalItems,
        books: coversFirst(result.items).map(toShowcaseBook),
      };
    }),
  );
  const searches = settled
    .filter((s): s is PromiseFulfilledResult<ExampleSearch> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((s) => s.books.length > 0);
  return {
    en: searches.filter((s) => s.lang === "en"),
    de: searches.filter((s) => s.lang === "de"),
  };
}

/**
 * The hero's opening selection: the booksellers' picks (an editorial collection, so no
 * popularity claim), in stock first. With no such collection showing, the best-selling
 * in-stock books stand in, labelled for what they are.
 */
export async function curatedPicks(): Promise<CuratedPicks> {
  const { items } = await getCollections();
  const picks = items.find((c) => c.kind === "STAFF_PICKS");
  if (picks && picks.books.length > 0) {
    const books = shelfBooks(picks.books, COLLECTION_SHELF_SIZE).map((b) => b.book);
    return {
      title: picks.title,
      href: routes.collection(picks.slug),
      books: coversFirst(books).slice(0, HERO_COVERS).map(toShowcaseBook),
    };
  }
  const { popular } = await homeBooks("en");
  return {
    title: "In stock today",
    href: routes.books(),
    books: popular.slice(0, HERO_COVERS).map(toShowcaseBook),
  };
}
