import {
  COLLECTION_SHELF_SIZE,
  type CollectionKind,
  type Language,
  type ProductSummary,
  type SearchChip,
} from "@shelfwise/shared";

import { shelfBooks } from "@/components/shop/collections/collection-labels";
import { EXAMPLE_PROMPTS } from "@/lib/example-prompts";
import { FORMAT_LABEL, routes } from "@/lib/routes";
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
  genreName: string;
  /** "Paperback" / "Hardcover": the edition whose cover and price are shown. */
  format: string;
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

/** One editorial collection in the hero's spotlight. */
export interface SpotlightCollection {
  slug: string;
  /** The tab's words: "Shelfwise selections", "Winter reads". */
  label: string;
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
    genreName: b.genre.name,
    format: FORMAT_LABEL[b.format],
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
 * The hero's spotlight: the editorial collections showing today (made in the admin, never
 * ranked by sales), in-stock books first, covers first. The staff picks are called
 * "Shelfwise selections": the shop chose them, which is all the label claims. With no
 * collection showing, in-stock books stand in, labelled for what they are.
 */
export async function spotlightCollections(): Promise<SpotlightCollection[]> {
  const { items } = await getCollections();
  const order: CollectionKind[] = ["STAFF_PICKS", "SEASONAL", "BOOK_CLUB"];
  const collections = items
    .filter((c) => c.books.length > 0)
    .toSorted((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
    .map((c) => ({
      slug: c.slug,
      label: c.kind === "STAFF_PICKS" ? "Shelfwise selections" : c.title,
      href: routes.collection(c.slug),
      books: coversFirst(shelfBooks(c.books, COLLECTION_SHELF_SIZE).map((b) => b.book))
        .slice(0, HERO_COVERS)
        .map(toShowcaseBook),
    }));
  if (collections.length > 0) return collections;
  const { popular } = await homeBooks("en");
  return [
    {
      slug: "in-stock",
      label: "In stock today",
      href: routes.books(),
      books: popular.slice(0, HERO_COVERS).map(toShowcaseBook),
    },
  ];
}
