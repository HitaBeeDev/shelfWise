import type { OrderSummary, WalletGiftCard } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { book } from "./edition-fixtures/book";
import { entry } from "./edition-fixtures/entry";
import { item } from "./edition-fixtures/item";
import { list } from "./edition-fixtures/list";
import { journalEvents } from "./journal-events";

describe("journalEvents", () => {
  it("merges every supported event by date, newest first, and never invents one", () => {
    const events = journalEvents({
      lists: [list([item(book("a"), "2026-11-03T10:00:00Z")])],
      entries: [entry("s1", "2026-11-01T10:00:00Z", null)],
      following: [
        {
          followedAt: "2026-11-05T10:00:00Z",
          author: { slug: "le-guin", name: "Ursula K. Le Guin", photo: null },
          bookCount: 3,
        },
      ],
      orders: [{ number: "SW-1", createdAt: "2026-11-04T10:00:00Z" } as OrderSummary],
      cards: [{ id: "c1", last4: "1234", addedAt: "2026-11-02T10:00:00Z" } as WalletGiftCard],
    });
    expect(events.map((e) => e.kind)).toEqual([
      "followed",
      "ordered",
      "saved",
      "giftCard",
      "shelved",
    ]);
    expect(journalEvents({})).toEqual([]);
  });

  it("links a shelf entry only when the shop still sells it", () => {
    const [event] = journalEvents({ entries: [entry("s1", "2026-11-01T10:00:00Z", null)] });
    expect(event).toMatchObject({ kind: "shelved", slug: null });
  });
});
