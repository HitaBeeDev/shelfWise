import {
  COLLECTION_SHELF_SIZE,
  type CollectionKind,
  type Language,
  type ProductSummary,
  type SearchChip,
} from "@shelfwise/shared";

import { shelfBooks } from "@/components/shop/collections/collection-labels";
import type { MessageKey } from "@/i18n/messages";
import { EXAMPLE_LABELS, EXAMPLE_PROMPTS } from "@/lib/example-prompts";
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
  genreName: string;
  /** The edition whose cover and price are shown (labelled in the page's language). */
  format: ProductSummary["format"];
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
  /** Its name from the admin: "Best of 2025–26". */
  label: string;
  /** A short, translated name for the hero's card, when the shop has one ("Critics' picks"). */
  labelKey: MessageKey | null;
  /** Its one-line description, from the admin: "From the critics' best-of-the-year lists." */
  note: string | null;
  href: string;
  books: ShowcaseBook[];
}

/** The collection the hero opens on, when it is showing (seeded: "Best of 2025–26"). */
const HERO_COLLECTION = "best-of-2025-26";

/** Short, customer-facing names for the hero's card ("Critics' picks · 1 of 3"). */
const HERO_LABELS: Record<string, MessageKey> = {
  "best-of-2025-26": "collection.criticsPicks",
  "staff-picks": "collection.shelfwiseSelections",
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
    format: b.format,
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
        label: EXAMPLE_LABELS[q] ?? q,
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
  // The hero's own collection first while it is showing, then by kind.
  const rank = (c: { slug: string; kind: CollectionKind }) =>
    c.slug === HERO_COLLECTION ? -1 : order.indexOf(c.kind);
  const collections = items
    .filter((c) => c.books.length > 0)
    .toSorted((a, b) => rank(a) - rank(b))
    .map((c) => ({
      slug: c.slug,
      // Short names for the hero's card; others keep their own title.
      label: c.title,
      labelKey: HERO_LABELS[c.slug] ?? null,
      note: c.description,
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
      labelKey: "home.popular.eyebrow",
      note: null,
      href: routes.books(),
      books: popular.slice(0, HERO_COVERS).map(toShowcaseBook),
    },
  ];
}
