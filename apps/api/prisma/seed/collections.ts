import type { CollectionKind } from "@shelfwise/shared";

/**
 * Demo curated collections (CHECKLIST 25.2), so the homepage shows each kind of shelf.
 * Books by ISBN; one missing from the catalog is skipped. The seed only creates them:
 * once staff have edited a collection in the admin panel, a reseed leaves it alone.
 * `pnpm collections:sync` (scripts/sync-collections.ts) replaces these four collections'
 * books with the lists below on purpose, saving books the shop doesn't have yet from
 * Open Library (D11): most of them are live books, not in the seed's own catalog.
 */
export interface CollectionSeed {
  slug: string;
  kind: CollectionKind;
  title: string;
  description: string;
  startsOn: string | null;
  endsOn: string | null;
  books: { isbn: string; note: string | null }[];
}

export const COLLECTIONS: CollectionSeed[] = [
  {
    // The home page hero shows this one first (web: components/shop/home/showcase.ts).
    // Its first three are pinned into the seed in scripts/catalog-plan.ts (FEATURED_BOOKS);
    // the rest come from Open Library live (`pnpm collections:sync`, docs/DECISIONS.md D11).
    slug: "best-of-2025-26",
    kind: "STAFF_PICKS",
    title: "Best of 2025–26",
    description: "From the critics' best-of-the-year lists.",
    startsOn: null,
    endsOn: null,
    books: [
      {
        isbn: "9780241770825",
        note: "Kiran Desai's long-awaited return. Two lives, three continents.",
      },
      { isbn: "9780525659181", note: "Two friends, two paths, one Southern town." },
      { isbn: "9781529435153", note: "A film director's bargain with the Third Reich." },
      { isbn: "9780593831878", note: "A lost teenager and an old widow save each other." },
      { isbn: "9780374616373", note: "One family across Japan, Korea and America." },
      { isbn: "9780008501860", note: "Two rivals walk into Hell to fetch their professor." },
    ],
  },
  {
    // Contemporary picks (2020–26), chosen 2026-12-03 and resolved on Open Library.
    slug: "staff-picks",
    kind: "STAFF_PICKS",
    title: "Staff picks",
    description: "The books we keep pressing into customers' hands.",
    startsOn: null,
    endsOn: null,
    books: [
      { isbn: "9780385550369", note: "Huck Finn's river, told by Jim. Funny and furious." },
      { isbn: "9780593418925", note: "A summer camp, a missing girl, a family's secrets." },
      { isbn: "9780374602635", note: "Two brothers, one grief, Rooney at her warmest." },
      { isbn: "9781035005680", note: "A nurse in Vietnam, and the war after coming home." },
      { isbn: "9781784744649", note: "Thirty years of friendship, built in video games." },
      { isbn: "9780593395561", note: "One astronaut, no memory, the best alien in years." },
      { isbn: "9783492076005", note: "Eine Chemikerin, eine Kochshow und sehr viel Mut." },
      { isbn: "9780593743775", note: "A whole town in one small shop, told with warmth." },
    ],
  },
  {
    slug: "winter-reads",
    kind: "SEASONAL",
    title: "Winter reads",
    description: "Snow, ice and long nights: books for the darkest months.",
    startsOn: "2026-11-15",
    endsOn: "2027-02-28",
    books: [
      { isbn: "9783969990650", note: "Weihnachten in Irland und ein leiser, mutiger Akt." },
      { isbn: "9780062968944", note: "A crime novel in a South Dakota winter." },
      { isbn: "9780316175678", note: "Alaska, a childless couple and a girl made of snow." },
      { isbn: "9780702300172", note: null },
    ],
  },
  {
    slug: "book-club",
    kind: "BOOK_CLUB",
    title: "Book club picks",
    description: "Books that start an argument. Our reading group's favourites.",
    startsOn: null,
    endsOn: null,
    books: [
      { isbn: "9780593655030", note: "Phones, childhood, and an argument at every table." },
      { isbn: "9780008532819", note: "Who gets to tell a story? You'll fight about the end." },
      { isbn: "9780593420317", note: "One fortune, four versions. Which one do you believe?" },
      { isbn: "9780063204157", note: "A widow, a night shift and a very clever octopus." },
      { isbn: "9783426282564", note: "Was wäre, wenn? Über all die Leben, die wir nicht leben." },
      { isbn: "9783492073349", note: "Liebe, Schuld und ein Hof in Dorset: Stoff für Abende." },
    ],
  },
];
