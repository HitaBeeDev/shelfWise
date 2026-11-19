import {
  type AdminCollection,
  type Collection,
  type CollectionInput,
  type CollectionKind,
} from "@shelfwise/shared";

import { db, type MockCollection, nextId } from "../db";
import { badRequest, conflict, handle, notFound } from "../define";
import { toSummary } from "./catalog";

const KIND_ORDER: Record<CollectionKind, number> = { STAFF_PICKS: 0, SEASONAL: 1, BOOK_CLUB: 2 };

/** Today in Berlin, like the API: a collection's dates are the shop's calendar days. */
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());

const isLive = (c: MockCollection, day = today()) =>
  (!c.startsOn || c.startsOn <= day) && (!c.endsOn || day <= c.endsOn);

function toPublic(c: MockCollection): Collection {
  const books = c.books.flatMap(({ productId, note }) => {
    const p = db.products.find((x) => x.id === productId && x.isActive);
    return p ? [{ book: toSummary(p), note }] : [];
  });
  return { slug: c.slug, kind: c.kind, title: c.title, description: c.description, books };
}

function toAdmin(c: MockCollection): AdminCollection {
  return {
    ...c,
    live: isLive(c),
    books: c.books.flatMap(({ productId, note }) => {
      const p = db.products.find((x) => x.id === productId);
      return p ? [{ book: { ...toSummary(p), isActive: p.isActive }, note }] : [];
    }),
  };
}

function apply(input: CollectionInput, id: string): MockCollection {
  if (db.collections.some((c) => c.slug === input.slug && c.id !== id)) {
    const message = "Another collection already uses this address.";
    throw conflict(message, { fieldErrors: { slug: [message] } });
  }
  if (input.books.some((b) => !db.products.some((p) => p.id === b.productId))) {
    const message = "Unknown book in the list.";
    throw badRequest(message, { fieldErrors: { books: [message] } });
  }
  return {
    id,
    kind: input.kind,
    title: input.title,
    slug: input.slug,
    description: input.description || null,
    startsOn: input.startsOn || null,
    endsOn: input.endsOn || null,
    books: input.books.map((b) => ({ productId: b.productId, note: b.note || null })),
    updatedAt: new Date().toISOString(),
  };
}

/** Curated collections (CHECKLIST 25.2), behaving like the real API. */
export const collectionHandlers = [
  handle("collections.list", () => ({
    items: db.settings.empty
      ? []
      : db.collections
          .filter((c) => isLive(c))
          .map(toPublic)
          .filter((c) => c.books.length > 0)
          .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
  })),

  handle("collections.get", ({ params }) => {
    const c = db.collections.find((x) => x.slug === params.slug && isLive(x));
    if (!c) throw notFound("Collection");
    return toPublic(c);
  }),

  handle("admin.collections.list", () => ({
    items: db.collections
      .map((c) => {
        const { books: _books, ...rest } = toAdmin(c);
        return { ...rest, bookCount: c.books.length };
      })
      .sort(
        (a, b) =>
          Number(b.live) - Number(a.live) ||
          KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
          a.title.localeCompare(b.title),
      ),
  })),

  handle("admin.collections.get", ({ params }) => {
    const c = db.collections.find((x) => x.id === params.id);
    if (!c) throw notFound("Collection");
    return toAdmin(c);
  }),

  handle("admin.collections.create", ({ body }) => {
    const c = apply(body, nextId("col"));
    db.collections.push(c);
    return toAdmin(c);
  }),

  handle("admin.collections.update", ({ params, body }) => {
    const i = db.collections.findIndex((x) => x.id === params.id);
    if (i < 0) throw notFound("Collection");
    const c = apply(body, params.id ?? "");
    db.collections[i] = c;
    return toAdmin(c);
  }),

  handle("admin.collections.delete", ({ params }) => {
    const before = db.collections.length;
    db.collections = db.collections.filter((x) => x.id !== params.id);
    if (db.collections.length === before) throw notFound("Collection");
  }),
];
