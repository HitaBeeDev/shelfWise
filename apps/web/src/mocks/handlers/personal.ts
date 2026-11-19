import {
  type Interests,
  INTERESTS_MAX,
  PERSONAL_SHELF_SIZE,
  type PersonalBook,
  type PersonalShelf,
  type PersonalShelves,
} from "@shelfwise/shared";

import type { MockProduct } from "../data/catalog";
import { db } from "../db";
import { badRequest, handle } from "../define";
import { toSummary } from "./catalog";

const PAID_OR_LATER = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];

const authorsOf = (p: MockProduct) =>
  p.authors.filter((a) => a.role === "AUTHOR").map((a) => a.author);
const rating = (p: MockProduct) => (3.5 * 5 + p.ratingAvg * p.ratingCount) / (5 + p.ratingCount);
const buyable = (p: MockProduct) => p.isActive && p.stock > 0;

/**
 * Personal shelves (CHECKLIST 25.2), simplified from the real API: the mock catalog has
 * no series and no embeddings, so "viewed" means the same genre as the newest viewed
 * book, and there is no series shelf. The rest follows the API: authors from paid
 * orders, chosen genres (and their sub-genres), never a bought work, each work once.
 */
function shelves(userId: string | null, viewed: readonly string[]): PersonalShelves {
  const bought = userId
    ? db.orders
        .filter((o) => o.userId === userId && PAID_OR_LATER.includes(o.status))
        .flatMap((o) => o.items.map((i) => db.products.find((p) => p.id === i.productId)))
        .filter((p) => p !== undefined)
    : [];
  const taken = new Set(bought.map((p) => p.workId));
  const result: PersonalShelf[] = [];
  const add = (
    kind: PersonalShelf["kind"],
    books: { p: MockProduct; reason: PersonalBook["reason"] }[],
  ) => {
    const fresh: PersonalBook[] = [];
    for (const { p, reason } of books) {
      if (taken.has(p.workId) || fresh.length === PERSONAL_SHELF_SIZE) continue;
      taken.add(p.workId);
      fresh.push({ book: toSummary(p), reason });
    }
    if (fresh.length > 0) result.push({ kind, books: fresh });
  };
  const best = (list: MockProduct[]) =>
    [...list].sort((a, b) => rating(b) - rating(a) || a.id.localeCompare(b.id));

  const authors = new Map(bought.flatMap(authorsOf).map((a) => [a.id, a]));
  add(
    "MORE_BY_AUTHORS",
    best(db.products.filter((p) => buyable(p) && authorsOf(p).some((a) => authors.has(a.id)))).map(
      (p) => {
        const { slug, name } = authorsOf(p).find((a) => authors.has(a.id))!;
        return { p, reason: { type: "author", author: { slug, name } } };
      },
    ),
  );

  const last = db.products.find((p) => p.id === viewed[0] && p.isActive);
  if (last) {
    const viewedWorks = new Set(
      viewed.flatMap((id) => db.products.find((p) => p.id === id)?.workId ?? []),
    );
    add(
      "SIMILAR_TO_VIEWED",
      best(
        db.products.filter(
          (p) => buyable(p) && p.genre.id === last.genre.id && !viewedWorks.has(p.workId),
        ),
      ).map((p) => ({ p, reason: { type: "viewed", title: last.title } })),
    );
  }

  const interests = new Set(userId ? (db.interests.get(userId) ?? []) : []);
  const genreOf = (p: MockProduct) => {
    const parentId = db.genres.find((g) => g.id === p.genre.id)?.parentId ?? null;
    const id = interests.has(p.genre.id)
      ? p.genre.id
      : parentId && interests.has(parentId)
        ? parentId
        : null;
    return id ? db.genres.find((g) => g.id === id)! : null;
  };
  add(
    "PICKED_FOR_YOU",
    best(db.products.filter((p) => buyable(p) && genreOf(p))).map((p) => ({
      p,
      reason: { type: "interest", genre: genreOf(p)!.name },
    })),
  );

  return { shelves: result };
}

export const personalHandlers = [
  handle("personal.shelves", ({ user, query }) =>
    db.settings.empty ? { shelves: [] } : shelves(user?.id ?? null, query.viewed),
  ),

  handle("account.interests", ({ user }): Interests => ({
    genreIds: db.interests.get(user!.id) ?? [],
  })),

  handle("account.updateInterests", ({ user, body }): Interests => {
    if (
      body.genreIds.length > INTERESTS_MAX ||
      body.genreIds.some((id) => !db.genres.some((g) => g.id === id))
    ) {
      const message = "Unknown genre in the list.";
      throw badRequest(message, { fieldErrors: { genreIds: [message] } });
    }
    db.interests.set(user!.id, [...body.genreIds]);
    return { genreIds: body.genreIds };
  }),
];
