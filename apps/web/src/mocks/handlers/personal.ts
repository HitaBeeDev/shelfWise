import {
  FOLLOWED_AUTHORS_MAX,
  type Interests,
  INTERESTS_MAX,
  PERSONAL_SHELF_SIZE,
  type PersonalBook,
  type PersonalShelf,
  type PersonalShelves,
  RECENTLY_VIEWED_MAX,
  type RecentlyViewedState,
  WISHLIST_MAX,
} from "@shelfwise/shared";

import type { MockProduct } from "../data/catalog";
import { db } from "../db";
import { badRequest, conflict, handle, notFound } from "../define";
import { toSummary } from "./catalog";

const followsOf = (userId: string) => db.following.get(userId) ?? [];
const authorBySlug = (slug: string) => {
  const author = db.authors.find((a) => a.slug === slug);
  if (!author) throw notFound("Author");
  return author;
};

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
const historyOf = (userId: string): RecentlyViewedState =>
  db.recentlyViewed.get(userId) ?? { remembering: false, productIds: [] };

const workOf = (productId: string) => db.products.find((p) => p.id === productId)?.workId;
const dismissedOf = (userId: string) => db.dismissed.get(userId) ?? new Set<string>();

function shelves(
  userId: string | null,
  browserViewed: readonly string[],
  browserHidden: readonly string[],
): PersonalShelves {
  // Signed in, the account's list counts (like the API); a guest's comes from the browser.
  const viewed = userId ? historyOf(userId).productIds : browserViewed;
  const recentShelf = (): PersonalShelf[] => {
    const books = viewed.flatMap((id) => {
      const p = db.products.find((x) => x.id === id && x.isActive);
      return p ? [{ book: toSummary(p), reason: { type: "recent" } as const }] : [];
    });
    return books.length > 0 ? [{ kind: "RECENTLY_VIEWED", books }] : [];
  };
  // Signed in without consent: none of their activity, only the history they opted into.
  if (userId && !db.personalizedAt.has(userId)) return { shelves: recentShelf() };
  const bought = userId
    ? db.orders
        .filter((o) => o.userId === userId && PAID_OR_LATER.includes(o.status))
        .flatMap((o) => o.items.map((i) => db.products.find((p) => p.id === i.productId)))
        .filter((p) => p !== undefined)
    : [];
  const hidden = userId
    ? [...dismissedOf(userId)]
    : browserHidden.flatMap((id) => workOf(id) ?? []);
  const taken = new Set([...bought.map((p) => p.workId), ...hidden]);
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

  result.push(...recentShelf());

  return { shelves: result };
}

export const personalHandlers = [
  handle("personal.shelves", ({ user, query }) =>
    db.settings.empty ? { shelves: [] } : shelves(user?.id ?? null, query.viewed, query.hidden),
  ),

  handle("account.recentlyViewed", ({ user }) => historyOf(user!.id)),

  handle("account.updateRecentlyViewed", ({ user, body }): RecentlyViewedState => {
    const current = historyOf(user!.id);
    const remembering = body.remembering ?? current.remembering;
    const known = (body.add ?? []).filter((id) => db.products.some((p) => p.id === id));
    const productIds = remembering
      ? [...new Set([...known, ...current.productIds])].slice(0, RECENTLY_VIEWED_MAX)
      : [];
    db.recentlyViewed.set(user!.id, { remembering, productIds });
    return { remembering, productIds };
  }),

  handle("account.clearRecentlyViewed", ({ user }) => {
    db.recentlyViewed.set(user!.id, { ...historyOf(user!.id), productIds: [] });
  }),

  handle("account.dismissals", ({ user }) => ({ count: dismissedOf(user!.id).size })),

  // The wishlist, like the API: per edition, newest first, idempotent, active books only.
  handle("account.wishlist", ({ user }) => ({
    items: (db.wishlist.get(user!.id) ?? []).flatMap(({ productId, addedAt }) => {
      const p = db.products.find((product) => product.id === productId && product.isActive);
      return p ? [{ addedAt, book: toSummary(p) }] : [];
    }),
  })),

  handle("account.wishlistAdd", ({ user, body }) => {
    const p = db.products.find((product) => product.id === body.productId && product.isActive);
    if (!p) throw notFound("Book");
    const list = db.wishlist.get(user!.id) ?? [];
    if (list.some((item) => item.productId === p.id)) return;
    if (list.length >= WISHLIST_MAX) {
      throw conflict(`Your wishlist is full (${WISHLIST_MAX} books). Remove some first.`);
    }
    db.wishlist.set(user!.id, [{ productId: p.id, addedAt: new Date().toISOString() }, ...list]);
  }),

  handle("account.wishlistRemove", ({ user, params }) => {
    const list = db.wishlist.get(user!.id) ?? [];
    db.wishlist.set(
      user!.id,
      list.filter((item) => item.productId !== params.productId),
    );
  }),

  // Following authors, like the API: idempotent, newest first. The mock sends no emails.
  handle("authors.followStatus", ({ user, params }) => {
    const { slug } = authorBySlug(params.slug ?? "");
    return { following: followsOf(user!.id).some((f) => f.slug === slug) };
  }),

  handle("authors.follow", ({ user, params }) => {
    const { slug } = authorBySlug(params.slug ?? "");
    const list = followsOf(user!.id);
    if (list.some((f) => f.slug === slug)) return;
    if (list.length >= FOLLOWED_AUTHORS_MAX) {
      throw conflict(`You follow ${FOLLOWED_AUTHORS_MAX} authors already. Unfollow some first.`);
    }
    db.following.set(user!.id, [{ slug, followedAt: new Date().toISOString() }, ...list]);
  }),

  handle("authors.unfollow", ({ user, params }) => {
    const { slug } = authorBySlug(params.slug ?? "");
    db.following.set(
      user!.id,
      followsOf(user!.id).filter((f) => f.slug !== slug),
    );
  }),

  handle("account.following", ({ user }) => ({
    items: followsOf(user!.id).flatMap(({ slug, followedAt }) => {
      const author = db.authors.find((a) => a.slug === slug);
      if (!author) return [];
      const bookCount = db.products.filter(
        (p) => p.isActive && p.authors.some((c) => c.author.slug === slug),
      ).length;
      return [{ followedAt, author: { slug, name: author.name, photo: author.photo }, bookCount }];
    }),
  })),

  handle("account.dismiss", ({ user, body }) => {
    const workId = workOf(body.productId);
    if (!workId) throw notFound("Book");
    db.dismissed.set(user!.id, dismissedOf(user!.id).add(workId));
  }),

  handle("account.undismiss", ({ user, params }) => {
    const workId = workOf(params.productId ?? "");
    if (!workId) throw notFound("Book");
    dismissedOf(user!.id).delete(workId);
  }),

  handle("account.clearDismissals", ({ user }) => {
    db.dismissed.delete(user!.id);
  }),

  handle("account.personalization", ({ user }) => {
    const since = db.personalizedAt.get(user!.id) ?? null;
    return { enabled: since !== null, since };
  }),

  handle("account.updatePersonalization", ({ user, body }) => {
    if (!body.enabled) db.personalizedAt.delete(user!.id);
    else if (!db.personalizedAt.has(user!.id))
      db.personalizedAt.set(user!.id, new Date().toISOString());
    const since = db.personalizedAt.get(user!.id) ?? null;
    return { enabled: since !== null, since };
  }),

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
