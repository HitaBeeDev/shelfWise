import type { CollectionKind } from "@shelfwise/shared";

/**
 * Demo curated collections (CHECKLIST 25.2), so the homepage shows each kind of shelf.
 * Books by ISBN; one missing from the catalog is skipped. The seed only creates them:
 * once staff have edited a collection in the admin panel, a reseed leaves it alone.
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
    // Its books are pinned into the catalog in scripts/catalog-plan.ts (FEATURED_BOOKS).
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
    ],
  },
  {
    slug: "staff-picks",
    kind: "STAFF_PICKS",
    title: "Staff picks",
    description: "The books we keep pressing into customers' hands.",
    startsOn: null,
    endsOn: null,
    books: [
      { isbn: "9781501173219", note: "Short chapters, a huge heart. Gone in a weekend." },
      { isbn: "9780141035215", note: "A murder on page one, and you still can't stop reading." },
      { isbn: "9781770105065", note: "Funny and furious at once. The audiobook's great too." },
      { isbn: "9780753189603", note: "Greek myth told as a love story. Bring tissues." },
      { isbn: "9783896670205", note: "Arundhati Roys Sprache ist ein Erlebnis für sich." },
      { isbn: "9780553256499", note: "Physics, safecracking and bongo drums." },
      { isbn: "9780385678834", note: "A mystery told by a narrator like no other." },
      { isbn: "9783518389546", note: "Fünfzehn Geschichten, eine ganze Stadt." },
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
      { isbn: "9783764531522", note: "Winter is coming, in German." },
      { isbn: "9783764150433", note: "Always winter and never Christmas, until now." },
      { isbn: "9780702300172", note: null },
      { isbn: "9783492229708", note: "Everest in a storm, told by a survivor." },
      { isbn: "9783492227087", note: "One man, Alaska, no way back." },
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
      { isbn: "9781785414749", note: "What makes a life worth living?" },
      { isbn: "9783492308700", note: "Heavy, long, and impossible to forget." },
      { isbn: "9783833301490", note: "Friendship, guilt and a kite." },
      { isbn: "9780739458211", note: "You'll disagree about the parents." },
      { isbn: "9780307588364", note: "Whose side are you on?" },
      { isbn: "9783548028958", note: "Steinbecks großes Familienepos." },
    ],
  },
];
