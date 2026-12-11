import type {
  FollowedAuthor,
  OrderSummary,
  ShelfEntry,
  WalletGiftCard,
  WishlistList,
} from "@shelfwise/shared";

import type { JournalEvent } from "./journal-event.types";
import { savedBooks } from "./saved-books";

/** Built only from what the account's own queries return; nothing is invented. */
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
