import type {
  FollowedAuthor,
  OrderSummary,
  PersonalShelf,
  ProductSummary,
  ShelfEntry,
  ShelfStatus,
  Shipment,
  WalletGiftCard,
  WishlistList,
} from "@shelfwise/shared";

/*
 * ★ The Reader's Edition, as data: pure functions over what the account's own queries
 * return. Nothing here is invented: every book, count and event is a row the API sent.
 */

/** A book on the overview's shelf: saved to a wishlist or put on the bookshelf. */
export interface ShelfBook {
  /** Stable across both sources, so a book moving from wishlist to shelf keeps its slot. */
  key: string;
  title: string;
  authorNames: string;
  /** The shop's edition (cover, link); null for a book the reader added from elsewhere. */
  book: ProductSummary | null;
  source: "wishlist" | "shelf";
  status: ShelfStatus | null;
  addedAt: string;
}

/** Wishlist entries, each edition once (a book can sit on several lists). */
export function savedBooks(lists: WishlistList[]) {
  const seen = new Set<string>();
  return lists
    .flatMap((list) => list.items)
    .toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))
    .filter((item) => !seen.has(item.productId) && !!seen.add(item.productId));
}

const workKey = (title: string, author: string) =>
  `${title.trim().toLowerCase()}|${author.trim().toLowerCase()}`;

/**
 * The shelf: saved books and bookshelf entries together, newest first, each work once
 * (the bookshelf wins: it says more about the reader than a heart does).
 */
export function shelfBooks(lists: WishlistList[], entries: ShelfEntry[], max = 6): ShelfBook[] {
  const fromShelf: ShelfBook[] = entries.map((e) => ({
    key: e.book ? `w:${e.book.workId}` : `t:${workKey(e.title, e.author)}`,
    title: e.book?.title ?? e.title,
    authorNames: e.book?.authorNames ?? e.author,
    book: e.book,
    source: "shelf",
    status: e.status,
    addedAt: e.addedAt,
  }));
  const fromWishlist: ShelfBook[] = savedBooks(lists).map((item) => ({
    key: `w:${item.book.workId}`,
    title: item.book.title,
    authorNames: item.book.authorNames,
    book: item.book,
    source: "wishlist",
    status: null,
    addedAt: item.addedAt,
  }));
  const seen = new Set<string>();
  return [...fromShelf, ...fromWishlist]
    .filter((b) => !seen.has(b.key) && !!seen.add(b.key))
    .toSorted((a, b) => b.addedAt.localeCompare(a.addedAt))
    .slice(0, max);
}

/** One line of "Your story so far". */
export type JournalEvent =
  | { kind: "saved"; at: string; id: string; book: ProductSummary }
  | { kind: "shelved"; at: string; id: string; title: string; slug: string | null }
  | { kind: "followed"; at: string; id: string; name: string; slug: string }
  | { kind: "ordered"; at: string; id: string; order: OrderSummary }
  | { kind: "giftCard"; at: string; id: string; last4: string };

/** Every supported event the account has, newest first. */
export function journalEvents(
  {
    lists = [],
    entries = [],
    following = [],
    orders = [],
    cards = [],
  }: {
    lists?: WishlistList[];
    entries?: ShelfEntry[];
    following?: FollowedAuthor[];
    orders?: OrderSummary[];
    cards?: WalletGiftCard[];
  },
  max = 6,
): JournalEvent[] {
  const events: JournalEvent[] = [
    ...savedBooks(lists).map((item): JournalEvent => ({
      kind: "saved",
      at: item.addedAt,
      id: `saved-${item.productId}`,
      book: item.book,
    })),
    ...entries.map((e): JournalEvent => ({
      kind: "shelved",
      at: e.addedAt,
      id: `shelved-${e.id}`,
      title: e.book?.title ?? e.title,
      slug: e.book && e.inShop ? e.book.slug : null,
    })),
    ...following.map((f): JournalEvent => ({
      kind: "followed",
      at: f.followedAt,
      id: `followed-${f.author.slug}`,
      name: f.author.name,
      slug: f.author.slug,
    })),
    ...orders.map((order): JournalEvent => ({
      kind: "ordered",
      at: order.createdAt,
      id: `ordered-${order.number}`,
      order,
    })),
    ...cards.map((card): JournalEvent => ({
      kind: "giftCard",
      at: card.addedAt,
      id: `card-${card.id}`,
      last4: card.last4,
    })),
  ];
  return events.toSorted((a, b) => b.at.localeCompare(a.at)).slice(0, max);
}

/**
 * New readers get a discovery-first edition; returning readers, their own books first.
 * Returning means the account has something of its own: a saved or shelved book, an
 * order, or a followed author.
 */
export function readerStage(counts: {
  saved: number;
  shelved: number;
  orders: number;
  following: number;
}): "new" | "returning" {
  return counts.saved + counts.shelved + counts.orders + counts.following > 0 ? "returning" : "new";
}

/** Personal recommendation shelves (not the reader's own history). */
const RECOMMENDATION_SHELVES = new Set<PersonalShelf["kind"]>([
  "NEXT_IN_SERIES",
  "MORE_BY_AUTHORS",
  "PICKED_FOR_YOU",
  "SIMILAR_TO_VIEWED",
]);

/**
 * Books the API picked for this reader, each work once, up to six. Only shelves the
 * reader consented to come back from the API, so an empty result means: no consent, or
 * nothing to go on yet. "Recently viewed" is history, never a recommendation.
 */
export function personalPicks(shelves: PersonalShelf[], max = 6) {
  const seen = new Set<string>();
  return shelves
    .filter((s) => RECOMMENDATION_SHELVES.has(s.kind))
    .flatMap((s) => s.books)
    .filter((b) => b.book.stock > 0 && !seen.has(b.book.workId) && !!seen.add(b.book.workId))
    .slice(0, max);
}

/** "07": the magazine's numerals. Real numbers, just padded. */
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** The parcel to show: the one still on its way, else the latest. */
export function currentShipment(shipments: Shipment[]): Shipment | undefined {
  const latest = shipments.toSorted((a, b) => b.shippedAt.localeCompare(a.shippedAt));
  return latest.find((s) => s.status !== "DELIVERED") ?? latest[0];
}
