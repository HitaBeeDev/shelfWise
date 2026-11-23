import { SHELF_MAX, SHELF_TAGS_PER_BOOK, type ShelfEntry } from "@shelfwise/shared";

import { db, type MockShelfEntry, nextId } from "../db";
import { badRequest, conflict, handle, notFound } from "../define";
import { toSummary } from "./catalog";

/*
 * ★ Bookshelf (CHECKLIST 25.6), like the API (BookshelfService): one entry per title for
 * shop books, books from elsewhere by title + author, status changes fill dates, imports
 * only fill gaps, orders never write here.
 */

const PAID = new Set(["PAID", "FULFILLED", "SHIPPED", "DELIVERED"]);
const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

const product = (id: string | null) => db.products.find((p) => p.id === id);
const boughtWorks = (userId: string) =>
  new Set(
    db.orders
      .filter((o) => o.userId === userId && PAID.has(o.status))
      .flatMap((o) => o.items.map((i) => product(i.productId)?.workId ?? "")),
  );

function toEntry(e: MockShelfEntry): ShelfEntry {
  const p = product(e.productId);
  return {
    id: e.id,
    status: e.status,
    book: p ? toSummary(p) : null,
    inShop: p?.isActive ?? false,
    title: p?.title ?? e.title ?? "",
    author: p?.authorNames ?? e.author ?? "",
    isbn: p?.isbn ?? e.isbn,
    pages: p?.pages ?? e.pages,
    owned: e.owned,
    bought: e.workId !== null && boughtWorks(e.userId).has(e.workId),
    startedOn: e.startedOn,
    finishedOn: e.finishedOn,
    currentPage: e.currentPage,
    rating: e.rating,
    notes: e.notes,
    tags: e.tags,
    addedAt: e.addedAt,
    updatedAt: e.updatedAt,
  };
}

const own = (userId: string, id: string) => {
  const e = db.shelf.find((x) => x.id === id && x.userId === userId);
  if (!e) throw notFound("Bookshelf entry");
  return e;
};

type Change = {
  status?: MockShelfEntry["status"];
  startedOn?: string | null;
  finishedOn?: string | null;
  currentPage?: number | null;
};

/** Same rules as the API's applyStatus + progressProblem. */
function applyProgress(e: MockShelfEntry, c: Change, pages: number | null) {
  const before = { ...e };
  for (const k of ["status", "startedOn", "finishedOn", "currentPage"] as const) {
    if (c[k] !== undefined) (e as unknown as Record<string, unknown>)[k] = c[k];
  }
  if (c.status !== undefined && c.status !== before.status) {
    if (c.status === "READING") {
      if (c.startedOn === undefined && (!before.startedOn || before.status === "READ")) {
        e.startedOn = today();
      }
      if (c.finishedOn === undefined) e.finishedOn = null;
      if (c.currentPage === undefined && before.status === "READ") e.currentPage = 0;
    }
    if (c.status === "READ") {
      if (c.finishedOn === undefined && !before.finishedOn) e.finishedOn = today();
      if (c.currentPage === undefined && pages !== null) e.currentPage = pages;
    }
  }
  const problem =
    e.startedOn && e.finishedOn && e.startedOn > e.finishedOn
      ? "The finish date is before the start date."
      : (e.startedOn ?? "") > tomorrow() || (e.finishedOn ?? "") > tomorrow()
        ? "That date is in the future."
        : e.currentPage !== null && pages !== null && e.currentPage > pages
          ? `This edition has ${pages} pages.`
          : null;
  if (problem) {
    Object.assign(e, before);
    throw badRequest(problem);
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

export const bookshelfHandlers = [
  handle("account.bookshelf", ({ user }) => {
    const entries = db.shelf
      .filter((e) => e.userId === user!.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(toEntry);
    const goals = [...(db.readingGoals.get(user!.id) ?? new Map<number, number>()).entries()]
      .sort(([a], [b]) => b - a)
      .map(([year, target]) => ({ year, target }));
    const tags = [...new Set(entries.flatMap((e) => e.tags))].sort((a, b) => a.localeCompare(b));
    return { entries, tags, goals };
  }),

  handle("account.bookshelfBook", ({ user, params }) => {
    const p = product(params.productId ?? null);
    if (!p) throw notFound("Book");
    const entry = db.shelf.find((e) => e.userId === user!.id && e.workId === p.workId);
    const purchases = db.orders
      .filter((o) => o.userId === user!.id && PAID.has(o.status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .flatMap((o) =>
        o.items
          .filter((i) => product(i.productId)?.workId === p.workId)
          .map((i) => ({
            orderNumber: o.number,
            orderedAt: o.createdAt,
            productId: i.productId!,
            format: i.format,
          })),
      );
    return { entry: entry ? toEntry(entry) : null, purchases };
  }),

  handle("account.bookshelfAdd", ({ user, body }) => {
    const mine = db.shelf.filter((e) => e.userId === user!.id);
    if (mine.length >= SHELF_MAX) throw conflict("Your bookshelf is full.");
    const p = body.productId ? product(body.productId) : undefined;
    if (body.productId && !p?.isActive) throw notFound("Book");
    if (p && mine.some((e) => e.workId === p.workId)) {
      throw conflict("This book is on your shelf already.");
    }
    const now = new Date().toISOString();
    const entry: MockShelfEntry = {
      id: nextId("shelf"),
      userId: user!.id,
      productId: p?.id ?? null,
      workId: p?.workId ?? null,
      title: p ? null : body.title!,
      author: p ? null : body.author!,
      isbn: p ? null : (body.isbn ?? null),
      pages: p ? null : (body.pages ?? null),
      status: null,
      owned: body.owned ?? false,
      startedOn: null,
      finishedOn: null,
      currentPage: null,
      rating: body.rating ?? null,
      notes: body.notes || null,
      tags: body.tags ?? [],
      addedAt: now,
      updatedAt: now,
    };
    applyProgress(entry, body, p?.pages ?? body.pages ?? null);
    db.shelf.push(entry);
    return toEntry(entry);
  }),

  handle("account.bookshelfUpdate", ({ user, params, body }) => {
    const e = own(user!.id, params.id ?? "");
    const fromShop = e.workId !== null;
    if (fromShop && [body.title, body.author, body.isbn, body.pages].some((v) => v !== undefined)) {
      throw badRequest("Title, author, ISBN and pages come from the shop for this book.");
    }
    if (!fromShop && body.productId !== undefined) {
      throw badRequest("That's a different book. Add it as its own entry.");
    }
    if (fromShop && body.productId && body.productId !== e.productId) {
      const p = product(body.productId);
      if (!p?.isActive) throw notFound("Book");
      if (p.workId !== e.workId)
        throw badRequest("That's a different book. Add it as its own entry.");
      e.productId = p.id;
    }
    if (!fromShop) {
      if (body.title !== undefined) e.title = body.title;
      if (body.author !== undefined) e.author = body.author;
      if (body.isbn !== undefined) e.isbn = body.isbn;
      if (body.pages !== undefined) e.pages = body.pages;
    }
    applyProgress(e, body, product(e.productId)?.pages ?? e.pages);
    if (body.owned !== undefined) e.owned = body.owned;
    if (body.rating !== undefined) e.rating = body.rating;
    if (body.notes !== undefined) e.notes = body.notes || null;
    if (body.tags !== undefined) e.tags = body.tags;
    e.updatedAt = new Date().toISOString();
    return toEntry(e);
  }),

  handle("account.bookshelfRemove", ({ user, params }) => {
    db.shelf = db.shelf.filter((e) => !(e.id === params.id && e.userId === user!.id));
  }),

  handle("account.readingGoal", ({ user, body }) => {
    const goals = db.readingGoals.get(user!.id) ?? new Map<number, number>();
    if (body.target === null) goals.delete(body.year);
    else goals.set(body.year, body.target);
    db.readingGoals.set(user!.id, goals);
  }),

  handle("account.bookshelfImport", ({ user, body }) => {
    const result = { added: 0, merged: 0, matched: 0, skipped: 0 };
    const now = new Date().toISOString();
    for (const row of body.rows) {
      const p = row.isbn ? db.products.find((x) => x.isbn === row.isbn && x.isActive) : undefined;
      if (p) result.matched++;
      const mine = db.shelf.filter((e) => e.userId === user!.id);
      const known = p
        ? mine.find((e) => e.workId === p.workId)
        : mine.find(
            (e) =>
              e.workId === null &&
              ((row.isbn && e.isbn === row.isbn) ||
                (norm(e.title ?? "") === norm(row.title) &&
                  norm(e.author ?? "") === norm(row.author))),
          );
      if (known) {
        if (known.status === null && row.status !== null) known.status = row.status;
        if (!known.owned && row.owned) known.owned = true;
        if (known.startedOn === null && known.finishedOn === null) {
          known.startedOn = row.startedOn;
          known.finishedOn = row.finishedOn;
        }
        known.rating ??= row.rating;
        if (known.notes === null && row.notes) known.notes = row.notes;
        known.tags = [...new Set([...known.tags, ...row.tags])].slice(0, SHELF_TAGS_PER_BOOK);
        result.merged++;
        continue;
      }
      if (mine.length >= SHELF_MAX) {
        result.skipped++;
        continue;
      }
      const pages = p ? p.pages : row.pages;
      db.shelf.push({
        id: nextId("shelf"),
        userId: user!.id,
        productId: p?.id ?? null,
        workId: p?.workId ?? null,
        title: p ? null : row.title,
        author: p ? null : row.author,
        isbn: p ? null : row.isbn,
        pages: p ? null : row.pages,
        status: row.status,
        owned: row.owned,
        startedOn: row.startedOn,
        finishedOn: row.finishedOn,
        currentPage: row.status === "READ" && pages !== null ? pages : null,
        rating: row.rating,
        notes: row.notes || null,
        tags: row.tags,
        addedAt: now,
        updatedAt: now,
      });
      result.added++;
    }
    return result;
  }),
];
