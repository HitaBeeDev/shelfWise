import type {
  OrderSummary,
  PersonalShelf,
  ProductSummary,
  ShelfEntry,
  Shipment,
  WalletGiftCard,
  WishlistList,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { ACCOUNT_LINKS } from "../AccountNav";
import {
  currentShipment,
  journalEvents,
  pad2,
  personalPicks,
  readerStage,
  savedBooks,
  shelfBooks,
} from "./edition-data";
import { firstName, nameScale } from "./EditionMasthead";
import { EDITION_DESTINATIONS } from "./EditionNav";

const book = (id: string, extra: Partial<ProductSummary> = {}) =>
  ({
    id,
    workId: `work-${id}`,
    slug: id,
    title: `Title ${id}`,
    authorNames: "A",
    stock: 1,
    ...extra,
  }) as ProductSummary;
const item = (b: ProductSummary, addedAt: string) =>
  ({ productId: b.id, addedAt, book: b }) as WishlistList["items"][number];
const list = (items: WishlistList["items"]) => ({ items }) as WishlistList;
const entry = (id: string, addedAt: string, b: ProductSummary | null, title = `Shelf ${id}`) =>
  ({
    id,
    addedAt,
    book: b,
    inShop: b !== null,
    title,
    author: "B",
    status: "READING",
  }) as ShelfEntry;

describe("savedBooks", () => {
  it("lists every saved edition once, newest first, across lists", () => {
    const a = book("a");
    const b = book("b");
    const lists = [
      list([item(a, "2026-11-01T10:00:00Z")]),
      list([item(b, "2026-11-20T10:00:00Z"), item(a, "2026-11-25T10:00:00Z")]),
    ];
    expect(savedBooks(lists).map((i) => i.productId)).toEqual(["a", "b"]);
  });
});

describe("shelfBooks", () => {
  it("merges wishlist and bookshelf, each work once, the bookshelf's entry winning", () => {
    const a = book("a");
    const b = book("b");
    const shelf = [
      entry("s1", "2026-11-10T10:00:00Z", a),
      entry("s2", "2026-11-30T10:00:00Z", null),
    ];
    const lists = [list([item(a, "2026-11-28T10:00:00Z"), item(b, "2026-11-29T10:00:00Z")])];
    const books = shelfBooks(lists, shelf);
    expect(books.map((x) => [x.key, x.source])).toEqual([
      ["t:shelf s2|b", "shelf"],
      ["w:work-b", "wishlist"],
      ["w:work-a", "shelf"],
    ]);
  });

  it("keeps at most six", () => {
    const lists = [
      list(Array.from({ length: 9 }, (_, i) => item(book(`b${i}`), `2026-11-0${i + 1}T10:00:00Z`))),
    ];
    expect(shelfBooks(lists, [])).toHaveLength(6);
  });
});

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

describe("readerStage", () => {
  it("is new until the account has something of its own", () => {
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 0 })).toBe("new");
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 1 })).toBe("returning");
    expect(readerStage({ saved: 1, shelved: 0, orders: 0, following: 0 })).toBe("returning");
  });
});

describe("personalPicks", () => {
  it("takes recommendations only, never the reader's history, each work once, in stock", () => {
    const shelves = [
      { kind: "RECENTLY_VIEWED", books: [{ book: book("r"), reason: { type: "recent" } }] },
      {
        kind: "PICKED_FOR_YOU",
        books: [
          { book: book("p"), reason: { type: "interest", genre: "Fantasy" } },
          { book: book("x", { stock: 0 }), reason: { type: "interest", genre: "Fantasy" } },
        ],
      },
      {
        kind: "MORE_BY_AUTHORS",
        books: [{ book: book("p"), reason: { type: "liked", title: "T" } }],
      },
    ] as PersonalShelf[];
    expect(personalPicks(shelves).map((p) => p.book.id)).toEqual(["p"]);
  });
});

describe("masthead", () => {
  it("greets by first name, or not at all", () => {
    expect(firstName("Anahita Amiri")).toBe("Anahita");
    expect(firstName("  ")).toBeNull();
    expect(firstName(undefined)).toBeNull();
  });
  it("steps long names down so they never overflow", () => {
    expect(nameScale("Ana")).toBe("text-[1.06em]");
    expect(nameScale("Maximilianus")).toBe("text-[0.78em]");
    expect(nameScale("Wolfeschlegelsteinhausen")).toBe("text-[0.58em]");
  });
});

describe("EditionNav", () => {
  it("reaches every account destination the sidebar does", () => {
    expect(new Set(EDITION_DESTINATIONS)).toEqual(new Set(ACCOUNT_LINKS.map((l) => l.href)));
  });
});

describe("currentShipment", () => {
  const parcel = (id: string, shippedAt: string, status: Shipment["status"]) =>
    ({ id, shippedAt, status }) as Shipment;

  it("shows the parcel still on its way before a delivered one, else the latest", () => {
    expect(
      currentShipment([
        parcel("first", "2026-11-20T10:00:00Z", "IN_TRANSIT"),
        parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
      ])?.id,
    ).toBe("first");
    expect(
      currentShipment([
        parcel("first", "2026-11-20T10:00:00Z", "DELIVERED"),
        parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
      ])?.id,
    ).toBe("second");
    expect(currentShipment([])).toBeUndefined();
  });
});

it("pads numerals without changing them", () => {
  expect(pad2(3)).toBe("03");
  expect(pad2(124)).toBe("124");
});
