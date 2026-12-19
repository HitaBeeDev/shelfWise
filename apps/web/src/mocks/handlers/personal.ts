import {
  DEMO_RESTRICTED,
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
  WISHLISTS_MAX,
} from "@shelfwise/shared";

import type { MockProduct } from "../data/catalog";
import { db, type MockWishlist, nextId, shopFacts } from "../db";
import { badRequest, conflict, handle, MockHttpError, notFound } from "../define";
import { toSummary } from "./catalog";

/** The list behind a share link; a wrong or revoked one is a 404. */
const sharedList = (token: string) => {
  const list = db.wishlists.find((l) => l.shareToken !== null && l.shareToken === token);
  if (!list) throw notFound("Shared wishlist");
  return list;
};
const listsOf = (userId: string) =>
  db.wishlists
    .filter((l) => l.userId === userId)
    .sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault) || a.createdAt.localeCompare(b.createdAt),
    );
/** Like the API: an any-format entry shows the title's best format in that language. */
const bestFirst = (a: MockProduct, b: MockProduct) =>
  Number(b.stock > 0) - Number(a.stock > 0) ||
  a.priceCents - b.priceCents ||
  a.id.localeCompare(b.id);
const toWishlist = (list: MockWishlist) => ({
  id: list.id,
  name: list.name,
  isDefault: list.isDefault,
  shareToken: list.shareToken,
  notify: list.notify,
  items: list.items.flatMap(({ productId, addedAt, note, anyFormat }) => {
    const p = db.products.find((product) => product.id === productId && product.isActive);
    if (!p) return [];
    const options = anyFormat
      ? db.products
          .filter((o) => o.isActive && o.workId === p.workId && o.language === p.language)
          .sort(bestFirst)
      : [];
    return [
      {
        productId,
        addedAt,
        note,
        anyFormat,
        book: toSummary(options[0] ?? p),
        formats: options.map((o) => ({
          id: o.id,
          slug: o.slug,
          isbn: o.isbn,
          format: o.format,
          language: o.language,
          priceCents: o.priceCents,
          stock: o.stock,
          outOfPrint: o.outOfPrint,
        })),
      },
    ];
  }),
});
const sameTitle = (a: string, b: string) => {
  const [x, y] = [db.products.find((p) => p.id === a), db.products.find((p) => p.id === b)];
  return !!x && !!y && x.workId === y.workId && x.language === y.language;
};
/** One entry per title once any format is on, like the API's `collapse`. */
const collapse = (list: MockWishlist, productId: string) => {
  const entries = list.items
    .filter((i) => sameTitle(i.productId, productId))
    .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  const keep = entries.find((e) => e.anyFormat);
  if (!keep || entries.length < 2) return;
  keep.note ??= entries.find((e) => e.note !== null)?.note ?? null;
  // Like the API: a buyer's mark on a folded entry moves to the one that stays.
  keep.claim ??= entries
    .filter((e) => e.claim)
    .sort((a, b) => a.claim!.claimedAt.localeCompare(b.claim!.claimedAt))[0]?.claim;
  list.items = list.items.filter((i) => i === keep || !entries.includes(i));
};
const mainList = (userId: string): MockWishlist => {
  const existing = db.wishlists.find((l) => l.userId === userId && l.isDefault);
  if (existing) return existing;
  const list: MockWishlist = {
    id: nextId("wl"),
    userId,
    name: "Wishlist",
    isDefault: true,
    shareToken: null,
    notify: false,
    createdAt: new Date().toISOString(),
    items: [],
  };
  db.wishlists.push(list);
  return list;
};
const ownList = (userId: string, listId: string) => {
  const list = db.wishlists.find((l) => l.id === listId && l.userId === userId);
  if (!list) throw notFound("Wishlist");
  return list;
};
const activeBook = (productId: string) => {
  const p = db.products.find((product) => product.id === productId && product.isActive);
  if (!p) throw notFound("Book");
  return p;
};
const assertNameFree = (userId: string, name: string, exceptId?: string) => {
  const taken = listsOf(userId).some(
    (l) => l.id !== exceptId && l.name.toLowerCase() === name.trim().toLowerCase(),
  );
  if (taken) throw conflict("You already have a wishlist with that name.");
};
const putItem = (
  userId: string,
  list: MockWishlist,
  productId: string,
  note?: string | null,
  anyFormat?: boolean,
) => {
  const existing = list.items.find((i) => i.productId === productId);
  const covering = list.items.find((i) => i.anyFormat && sameTitle(i.productId, productId));
  if (existing ?? covering) {
    const entry = existing ?? covering!;
    if (note !== undefined) entry.note = note;
    if (existing && anyFormat) existing.anyFormat = true;
  } else {
    const total = listsOf(userId).reduce((sum, l) => sum + l.items.length, 0);
    if (total >= WISHLIST_MAX) {
      throw conflict(`Your wishlists are full (${WISHLIST_MAX} books). Remove some first.`);
    }
    list.items.unshift({
      productId,
      addedAt: new Date().toISOString(),
      note: note ?? null,
      anyFormat: anyFormat ?? false,
    });
  }
  if (anyFormat) collapse(list, productId);
};
/** A random, URL-safe share token, like the API's. */
const mockToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".charAt(b % 64),
  ).join("");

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
 * Personal shelves, simplified from the real API: the mock catalog has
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

/** The heart's save, for "move to wishlist" from the cart. */
export function addToMainWishlist(userId: string, productId: string) {
  activeBook(productId);
  putItem(userId, mainList(userId), productId, undefined, false);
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

  // Wishlists, like the API: a main list made on first use, named
  // lists, notes, moving, sharing by link; idempotent; active books only.
  handle("account.wishlists", ({ user }) => ({
    lists: listsOf(user!.id).map(toWishlist),
  })),

  handle("account.wishlistAdd", ({ user, body }) => {
    activeBook(body.productId);
    putItem(user!.id, mainList(user!.id), body.productId, undefined, body.anyFormat);
  }),

  handle("account.wishlistRemove", ({ user, params }) => {
    for (const list of listsOf(user!.id)) {
      list.items = list.items.filter(
        (i) =>
          i.productId !== params.productId &&
          !(i.anyFormat && sameTitle(i.productId, params.productId ?? "")),
      );
    }
  }),

  handle("account.wishlistCreate", ({ user, body }) => {
    mainList(user!.id);
    const lists = listsOf(user!.id);
    if (lists.length >= WISHLISTS_MAX) {
      throw conflict(`You have ${WISHLISTS_MAX} wishlists already. Delete one first.`);
    }
    assertNameFree(user!.id, body.name);
    const list: MockWishlist = {
      id: nextId("wl"),
      userId: user!.id,
      name: body.name,
      isDefault: false,
      shareToken: null,
      notify: false,
      createdAt: new Date().toISOString(),
      items: [],
    };
    db.wishlists.push(list);
    return toWishlist(list);
  }),

  handle("account.wishlistUpdate", ({ user, params, body }) => {
    const list = ownList(user!.id, params.listId ?? "");
    if (body.name !== undefined) {
      assertNameFree(user!.id, body.name, list.id);
      list.name = body.name;
    }
    // In the hosted demo the list exists only in this browser: a link would open nowhere else.
    if (body.shared === true && shopFacts) {
      throw new MockHttpError(403, "Forbidden", DEMO_RESTRICTED);
    }
    if (body.shared === true) list.shareToken = mockToken();
    if (body.shared === false) list.shareToken = null;
    // The mock sends no emails; it only keeps the switch.
    if (body.notify !== undefined) list.notify = body.notify;
    return toWishlist(list);
  }),

  handle("account.wishlistDelete", ({ user, params }) => {
    const list = listsOf(user!.id).find((l) => l.id === params.listId);
    if (!list) return;
    if (list.isDefault) throw conflict("Your main wishlist can't be deleted. Rename it instead.");
    db.wishlists = db.wishlists.filter((l) => l !== list);
  }),

  handle("account.wishlistItemAdd", ({ user, params, body }) => {
    const list = ownList(user!.id, params.listId ?? "");
    activeBook(body.productId);
    putItem(
      user!.id,
      list,
      body.productId,
      body.note === undefined ? undefined : body.note || null,
    );
  }),

  handle("account.wishlistItemUpdate", ({ user, params, body }) => {
    const list = ownList(user!.id, params.listId ?? "");
    const item = list.items.find((i) => i.productId === params.productId);
    if (!item) throw notFound("Wishlist entry");
    if (body.note !== undefined) item.note = body.note || null;
    if (body.anyFormat !== undefined) item.anyFormat = body.anyFormat;
    if (body.anyFormat) collapse(list, item.productId);
    if (body.moveTo && body.moveTo !== list.id) {
      const target = ownList(user!.id, body.moveTo);
      const there = target.items.find((i) => i.productId === item.productId);
      // Like the API (a new row on the other list): a buyer's mark doesn't come along.
      delete item.claim;
      if (there) there.note ??= item.note;
      else
        target.items = [item, ...target.items].sort((x, y) => y.addedAt.localeCompare(x.addedAt));
      list.items = list.items.filter((i) => i !== item);
      collapse(target, item.productId);
    }
  }),

  handle("account.wishlistItemRemove", ({ user, params }) => {
    const list = listsOf(user!.id).find((l) => l.id === params.listId);
    if (list) list.items = list.items.filter((i) => i.productId !== params.productId);
  }),

  handle("wishlists.shared", ({ params }) => {
    const list = sharedList(params.token ?? "");
    const owner = db.users.find((u) => u.id === list.userId);
    const { items } = toWishlist(list);
    return { name: list.name, owner: owner?.name.split(" ")[0] ?? "A reader", items };
  }),

  // Gift claims, like the API: the owner sees none and can't claim.
  handle("wishlists.claims", ({ user, params }) => {
    const list = sharedList(params.token ?? "");
    if (user?.id === list.userId) return { hidden: true, claims: [] };
    return {
      hidden: false,
      claims: list.items
        .filter((i) => i.claim && db.products.some((p) => p.id === i.productId && p.isActive))
        .map((i) => ({
          productId: i.productId,
          claimedAt: i.claim!.claimedAt,
          buyerName: i.claim!.buyerName,
        }))
        .sort((a, b) => a.claimedAt.localeCompare(b.claimedAt)),
    };
  }),

  handle("wishlists.claim", ({ user, params, body }) => {
    const list = sharedList(params.token ?? "");
    if (user?.id === list.userId) {
      throw new MockHttpError(
        403,
        "Forbidden",
        "This is your own list: what others buy stays a surprise.",
      );
    }
    const item = list.items.find(
      (i) =>
        i.productId === body.productId &&
        db.products.some((p) => p.id === i.productId && p.isActive),
    );
    if (!item) throw notFound("Wishlist entry");
    if (item.claim) throw conflict("Someone already marked this one as bought.");
    const claimToken = `${nextId("gift")}_mock_claim_token`; // matches giftClaimTokenSchema
    item.claim = {
      buyerName: body.buyerName || null,
      claimToken,
      claimedAt: new Date().toISOString(),
    };
    return { claimToken };
  }),

  handle("wishlists.releaseClaim", ({ params, body }) => {
    const list = sharedList(params.token ?? "");
    const item = list.items.find((i) => i.productId === params.productId);
    if (!item?.claim || item.claim.claimToken !== body.claimToken) {
      throw notFound("Your 'bought' mark");
    }
    delete item.claim;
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
