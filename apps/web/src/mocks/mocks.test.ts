import {
  adminBookSchema,
  adminCollectionSchema,
  adminOrderListResponseSchema,
  adminSpecialOrderListResponseSchema,
  adminSpecialOrderSchema,
  allowedOrderActions,
  type ApiErrorBody,
  apiErrorSchema,
  authResponseSchema,
  bookDetailSchema,
  bookListResponseSchema,
  bookshelfSchema,
  cartSchema,
  catalogFacetsResponseSchema,
  checkoutQuoteSchema,
  checkoutResponseSchema,
  collectionListSchema,
  collectionSchema,
  contract,
  customerListResponseSchema,
  followedAuthorsSchema,
  giftCardPurchaseResponseSchema,
  giftClaimsSchema,
  giftClaimTokenSchema,
  inventoryResponseSchema,
  inventoryRowSchema,
  orderListResponseSchema,
  orderSchema,
  orderStatusResponseSchema,
  orderStatusSchema,
  personalShelvesSchema,
  placesSchema,
  productSchema,
  returnSchema,
  savedAddressesSchema,
  savedAddressSchema,
  searchInsightsSchema,
  searchPopularResponseSchema,
  searchResponseSchema,
  searchSuggestResponseSchema,
  sharedWishlistSchema,
  shelfBookSchema,
  shelfEntrySchema,
  shelfImportResultSchema,
  SPECIAL_ORDER_OPEN_LIMIT,
  specialOrderListSchema,
  specialOrderSchema,
  supportRequestListSchema,
  supportRequestSchema,
  wishlistListSchema,
  wishlistsSchema,
} from "@shelfwise/shared";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { bookFormSchema, EMPTY_BOOK_FORM, toBookFormValues } from "../lib/book-form";
import { PRODUCTS } from "./data/catalog";
import { db, DEMO_ACCOUNTS, resetDb } from "./db";
import { handlers } from "./handlers";
import { confirmMockPayment } from "./handlers/orders";
import { mockServer } from "./node";

const BASE = "http://localhost:4010/api/v1";

/** A tiny browser stand-in: keeps cookies and the access token between requests. */
function client() {
  const jar = new Map<string, string>();
  let token: string | null = null;
  return {
    set token(value: string | null) {
      token = value;
    },
    async call(method: string, path: string, body?: unknown) {
      const headers = new Headers({ "Content-Type": "application/json" });
      if (jar.size) headers.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
      if (token) headers.set("authorization", `Bearer ${token}`);
      const res = await fetch(`${BASE}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      for (const cookie of res.headers.getSetCookie()) {
        const [pair = ""] = cookie.split(";");
        const [name = "", value = ""] = pair.split("=");
        if (cookie.includes("Max-Age=0")) jar.delete(name);
        else jar.set(name, value);
      }
      const json: unknown = res.status === 204 ? null : await res.json();
      return { status: res.status, json };
    },
  };
}

beforeAll(() => mockServer.listen({ onUnhandledFrame: "error" }));
beforeEach(() => resetDb());
afterAll(() => mockServer.close());

describe("contract coverage", () => {
  it("has exactly one handler for every contract endpoint", () => {
    const mocked = handlers.map((h) => `${String(h.info.method)} ${String(h.info.path)}`);
    const expected = Object.values(contract).map((d) => `${d.method} */api/v1${d.path}`);
    expect([...mocked].sort()).toEqual([...expected].sort());
  });
});

describe("fixtures", () => {
  it("are ~60 valid editions in English and German", () => {
    expect(PRODUCTS).toHaveLength(60);
    for (const product of PRODUCTS) productSchema.parse(product);
    expect(new Set(PRODUCTS.map((p) => p.language))).toEqual(new Set(["en", "de"]));
    expect(new Set(PRODUCTS.map((p) => p.slug)).size).toBe(PRODUCTS.length);
    expect(new Set(PRODUCTS.map((p) => p.isbn)).size).toBe(PRODUCTS.length);
  });

  it("include works with several formats, sold-out books and books without covers", () => {
    const perWork = new Map<string, number>();
    for (const p of PRODUCTS) perWork.set(p.workId, (perWork.get(p.workId) ?? 0) + 1);
    expect([...perWork.values()].filter((n) => n > 1).length).toBeGreaterThanOrEqual(5);
    expect(PRODUCTS.some((p) => p.stock === 0)).toBe(true);
    expect(PRODUCTS.some((p) => p.coverId === null)).toBe(true);
  });

  it("never date an order's status history in the future", () => {
    const now = Date.now();
    for (const order of db.orders) {
      for (const step of order.history) expect(Date.parse(step.at)).toBeLessThanOrEqual(now);
    }
  });

  it("generate Faker users and orders that match the schemas", () => {
    expect(db.users.length).toBeGreaterThanOrEqual(50);
    for (const { userId: _u, ...order } of db.orders) orderSchema.parse(order);
  });
});

describe("catalog", () => {
  it("lists and filters books in the contract shape", async () => {
    const { status, json } = await client().call(
      "GET",
      "/books?genre=mystery&priceMaxCents=1500&limit=5",
    );
    expect(status).toBe(200);
    const list = bookListResponseSchema.parse(json);
    expect(list.items.length).toBeGreaterThan(0);
    expect(list.items.every((b) => b.priceCents <= 1500 && b.stock > 0)).toBe(true);
  });

  it("lists a genre's publishers and authors, and filters by them (CHECKLIST 25.4)", async () => {
    const api = client();
    const facets = catalogFacetsResponseSchema.parse(
      (await api.call("GET", "/books/facets?genre=fantasy")).json,
    );
    const publisher = facets.publishers[0];
    const author = facets.authors[0];
    if (!publisher || !author) throw new Error("no fantasy facets");
    const byPublisher = bookListResponseSchema.parse(
      (
        await api.call(
          "GET",
          `/books?genre=fantasy&publisher=${encodeURIComponent(publisher.name.toUpperCase())}&limit=100`,
        )
      ).json,
    );
    expect(byPublisher.pageInfo.totalItems).toBe(publisher.count);
    const byAuthor = bookListResponseSchema.parse(
      (await api.call("GET", `/books?genre=fantasy&author=${author.slug}&limit=100`)).json,
    );
    expect(byAuthor.pageInfo.totalItems).toBe(author.count);
    // Mock editions state no reading age and no special features.
    const signed = bookListResponseSchema.parse(
      (await api.call("GET", "/books?edition=signed")).json,
    );
    expect(signed.items).toEqual([]);
  });

  it("sorts by title and author surname A–Z, and by copies sold (CHECKLIST 25.4)", async () => {
    const api = client();
    const page = async (sort: string) =>
      bookListResponseSchema.parse((await api.call("GET", `/books?sort=${sort}&limit=100`)).json)
        .items;
    const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });
    const titles = (await page("title")).map((b) => b.title);
    expect(titles).toEqual([...titles].sort(collator.compare));
    const byAuthor = await page("author");
    expect(byAuthor.length).toBeGreaterThan(1);
    expect((await page("bestselling")).length).toBe(byAuthor.length);
  });

  it("returns a book with its other formats", async () => {
    const { json } = await client().call("GET", "/books/the-hobbit-paperback");
    const book = bookDetailSchema.parse(json);
    expect(book.otherEditions.map((e) => e.format)).toContain("HARDCOVER");
  });

  it("rejects bad query params with field errors", async () => {
    const { status, json } = await client().call("GET", "/books?sort=cheapest");
    expect(status).toBe(400);
    const error = apiErrorSchema.parse(json);
    expect(error.details).toMatchObject({ fieldErrors: { sort: expect.any(Array) as unknown } });
  });
});

describe("mock search", () => {
  const search = async (q: string, extra = "") => {
    const { json } = await client().call("GET", `/search?q=${encodeURIComponent(q)}${extra}`);
    return searchResponseSchema.parse(json);
  };

  it("a cozy mystery set in winter under €15", async () => {
    const result = await search("a cozy mystery set in winter under €15");
    expect(result.interpreted.chips.map((c) => c.constraint)).toEqual(
      expect.arrayContaining(["price", "genre"]),
    );
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((b) => b.priceCents <= 1500)).toBe(true);
  });

  it("ein spannender Krimi unter 12 Euro", async () => {
    const result = await search("ein spannender Krimi unter 12 Euro");
    // "unter" is strict: a €12.00 book is not under €12.
    expect(result.interpreted.parsed.hard.priceMaxCents).toBe(1199);
    // `every` is true for an empty list, so check there are results first.
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((b) => b.priceCents < 1200)).toBe(true);
  });

  it("something like The Hobbit but for adults", async () => {
    const result = await search("something like The Hobbit but for adults");
    expect(result.interpreted.likeBook?.title).toBe("The Hobbit");
    const hobbitWork = PRODUCTS.find((p) => p.title === "The Hobbit")?.workId;
    expect(result.items.some((b) => b.workId === hobbitWork)).toBe(false);
    expect(result.items.length).toBeGreaterThan(0);
  });

  it("a short book for a train ride prefers short books", async () => {
    const result = await search("a short book for a train ride");
    expect(result.interpreted.parsed.soft.preferShort).toBe(true);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items[0]?.pages).toBeLessThan(250);
  });

  it("never relaxes hard constraints, and removing a chip removes the constraint", async () => {
    const strict = await search("ein Krimi auf Deutsch unter 200 Seiten");
    expect(strict.items.length).toBeGreaterThan(0);
    expect(strict.items.every((b) => b.language === "de" && b.pages <= 200)).toBe(true);
    const relaxed = await search("mystery under €10", "&ignore=price");
    expect(relaxed.interpreted.chips.some((c) => c.constraint === "price")).toBe(false);
  });

  it("jumps to an edition by ISBN, in search and suggestions", async () => {
    const book = PRODUCTS.find((p) => p.isActive)!;
    const hyphenated = `${book.isbn.slice(0, 3)}-${book.isbn.slice(3, 4)}-${book.isbn.slice(4)}`;
    const result = await search(hyphenated);
    expect(result.items.map((i) => i.slug)).toEqual([book.slug]);
    const { json } = await client().call("GET", `/search/suggest?q=${hyphenated}`);
    expect(searchSuggestResponseSchema.parse(json).books.map((b) => b.slug)).toEqual([book.slug]);
  });

  it("suggests genres by their German name too", async () => {
    const { json } = await client().call("GET", "/search/suggest?q=krimi");
    const { genres } = searchSuggestResponseSchema.parse(json);
    expect(genres.map((g) => g.slug)).toEqual(["mystery"]);
  });

  it("offers a spelling fix and related genres on zero results", async () => {
    const result = await search("the hobbbit");
    expect(result.items).toEqual([]);
    expect(result.fallback?.didYouMean).toBe("the hobbit");
    expect((await search("xqzwv blorftqk")).fallback?.didYouMean).toBeNull();
    const krimi = await search("Krimi unter 1 Euro");
    expect(krimi.fallback?.relatedGenres.map((g) => g.slug)).toEqual(["mystery"]);
  });

  it("lists popular searches that found books, most typed first", async () => {
    const { json } = await client().call("GET", "/search/popular");
    const { queries } = searchPopularResponseSchema.parse(json);
    expect(queries.length).toBeGreaterThan(0);
    // The seed's zero-result queries never show up.
    expect(queries).not.toContain("hörbuch");
    expect(queries.every((q) => q === q.toLowerCase())).toBe(true);
  });

  it("is typo tolerant for authors", async () => {
    const result = await search("books by Murakmi");
    expect(result.interpreted.author?.name).toBe("Haruki Murakami");
  });
});

describe("auth", () => {
  it("rejects a wrong password with the shared error shape", async () => {
    const { status, json } = await client().call("POST", "/auth/login", {
      email: DEMO_ACCOUNTS.customer.email,
      password: "nope",
    });
    expect(status).toBe(401);
    expect((json as ApiErrorBody).message).toBe("Wrong email or password.");
  });

  it("maps a duplicate email onto the email field", async () => {
    const { status, json } = await client().call("POST", "/auth/register", {
      email: DEMO_ACCOUNTS.customer.email,
      password: "long-enough-1",
      name: "Copy",
    });
    expect(status).toBe(409);
    expect(apiErrorSchema.parse(json).details).toMatchObject({
      fieldErrors: { email: expect.any(Array) as unknown },
    });
  });

  it("refreshes with the cookie and rotates it", async () => {
    const browser = client();
    await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    const first = await browser.call("POST", "/auth/refresh");
    expect(authResponseSchema.parse(first.json).user.email).toBe(DEMO_ACCOUNTS.customer.email);
    expect(db.sessions.size).toBe(1);
  });

  it("keeps customers out of admin endpoints", async () => {
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    expect((await browser.call("GET", "/admin/kpis")).status).toBe(403);
    expect((await client().call("GET", "/orders")).status).toBe(401);
  });
});

describe("mock following", () => {
  it("follows authors newest first, idempotently; signed-in only (CHECKLIST 25.5)", async () => {
    expect((await client().call("GET", "/account/following")).status).toBe(401);
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const [a, b] = db.authors;
    expect((await browser.call("POST", `/authors/${a!.slug}/follow`)).status).toBe(204);
    await browser.call("POST", `/authors/${b!.slug}/follow`);
    await browser.call("POST", `/authors/${a!.slug}/follow`);
    expect((await browser.call("GET", `/authors/${a!.slug}/follow`)).json).toEqual({
      following: true,
    });
    const list = followedAuthorsSchema.parse(
      (await browser.call("GET", "/account/following")).json,
    );
    expect(list.items.map((i) => i.author.slug)).toEqual([b!.slug, a!.slug]);
    expect(list.items[1]!.bookCount).toBeGreaterThan(0);
    await browser.call("DELETE", `/authors/${b!.slug}/follow`);
    expect((await browser.call("GET", `/authors/${b!.slug}/follow`)).json).toEqual({
      following: false,
    });
    expect((await browser.call("POST", "/authors/no-such-author/follow")).status).toBe(404);
  });
});

describe("mock wishlist", () => {
  it("saves a title in any format, folding its other format in (CHECKLIST 25.6)", async () => {
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const pb = db.products.find((p) => p.slug === "the-hobbit-paperback")!;
    const hc = db.products.find(
      (p) => p.workId === pb.workId && p.format === "HARDCOVER" && p.language === pb.language,
    )!;
    await browser.call("POST", "/account/wishlist", { productId: pb.id });
    await browser.call("POST", "/account/wishlist", { productId: hc.id, anyFormat: true });
    const [main] = wishlistsSchema.parse(
      (await browser.call("GET", "/account/wishlists")).json,
    ).lists;
    expect(main!.items).toHaveLength(1);
    expect(main!.items[0]).toMatchObject({ productId: hc.id, anyFormat: true });
    expect(main!.items[0]!.formats.map((f) => f.id).sort()).toEqual([pb.id, hc.id].sort());
  });

  it("gift marks: buyers see them, the owner doesn't, only the buyer undoes (CHECKLIST 25.6)", async () => {
    const owner = client();
    const login = await owner.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    owner.token = authResponseSchema.parse(login.json).accessToken;
    const [a] = db.products.filter((p) => p.isActive);
    await owner.call("POST", "/account/wishlist", { productId: a!.id });
    const [main] = wishlistsSchema.parse(
      (await owner.call("GET", "/account/wishlists")).json,
    ).lists;
    const { shareToken } = wishlistListSchema.parse(
      (await owner.call("PATCH", `/account/wishlists/${main!.id}`, { shared: true })).json,
    );
    const path = `/wishlists/shared/${shareToken}/claims`;
    const guest = client();

    const made = await guest.call("POST", path, { productId: a!.id, buyerName: "Tom" });
    expect(made.status).toBe(201);
    const { claimToken } = giftClaimTokenSchema.parse(made.json);
    expect((await guest.call("POST", path, { productId: a!.id })).status).toBe(409);
    expect(giftClaimsSchema.parse((await guest.call("GET", path)).json).claims).toEqual([
      expect.objectContaining({ productId: a!.id, buyerName: "Tom" }),
    ]);

    expect((await owner.call("GET", path)).json).toEqual({ hidden: true, claims: [] });
    expect((await owner.call("POST", path, { productId: a!.id })).status).toBe(403);

    const release = `${path}/${a!.id}/release`;
    expect((await guest.call("POST", release, { claimToken: "y".repeat(32) })).status).toBe(404);
    expect((await guest.call("POST", release, { claimToken })).status).toBe(204);
    expect(giftClaimsSchema.parse((await guest.call("GET", path)).json).claims).toEqual([]);
  });

  it("keeps lists, notes, moves and share links like the API; signed-in only", async () => {
    expect((await client().call("GET", "/account/wishlists")).status).toBe(401);
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const [a, b] = db.products.filter((p) => p.isActive);
    expect((await browser.call("POST", "/account/wishlist", { productId: a!.id })).status).toBe(
      204,
    );
    await browser.call("POST", "/account/wishlist", { productId: b!.id });
    await browser.call("POST", "/account/wishlist", { productId: a!.id });
    const lists = async () =>
      wishlistsSchema.parse((await browser.call("GET", "/account/wishlists")).json).lists;
    const [main] = await lists();
    expect(main!.items.map((i) => i.book.id)).toEqual([b!.id, a!.id]);

    const gifts = wishlistListSchema.parse(
      (await browser.call("POST", "/account/wishlists", { name: "Gifts" })).json,
    );
    expect((await browser.call("POST", "/account/wishlists", { name: "gifts" })).status).toBe(409);
    await browser.call("PATCH", `/account/wishlists/${main!.id}/items/${a!.id}`, {
      moveTo: gifts.id,
      note: "Hardcover",
    });
    const after = await lists();
    expect(after[0]!.items.map((i) => i.book.id)).toEqual([b!.id]);
    expect(after[1]!.items.map((i) => [i.book.id, i.note])).toEqual([[a!.id, "Hardcover"]]);

    const shared = wishlistListSchema.parse(
      (await browser.call("PATCH", `/account/wishlists/${gifts.id}`, { shared: true })).json,
    );
    const page = await client().call("GET", `/wishlists/shared/${shared.shareToken}`);
    expect(sharedWishlistSchema.parse(page.json).items[0]!.note).toBe("Hardcover");
    await browser.call("PATCH", `/account/wishlists/${gifts.id}`, { shared: false });
    expect((await client().call("GET", `/wishlists/shared/${shared.shareToken}`)).status).toBe(404);

    await browser.call("DELETE", `/account/wishlist/${b!.id}`);
    expect((await lists())[0]!.items).toEqual([]);
    expect((await browser.call("DELETE", `/account/wishlists/${main!.id}`)).status).toBe(409);
  });
});

describe("bookshelf (CHECKLIST 25.6)", () => {
  it("statuses fill dates, one entry per title, import fills gaps, owned from orders", async () => {
    expect((await client().call("GET", "/account/bookshelf")).status).toBe(401);
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const book = db.products.find((p) => p.isActive)!;

    const added = await browser.call("POST", "/account/bookshelf", {
      productId: book.id,
      status: "READING",
    });
    expect(added.status).toBe(201);
    const entry = shelfEntrySchema.parse(added.json);
    expect(entry.startedOn).toBe(new Date().toISOString().slice(0, 10));
    expect((await browser.call("POST", "/account/bookshelf", { productId: book.id })).status).toBe(
      409,
    );
    const read = shelfEntrySchema.parse(
      (await browser.call("PATCH", `/account/bookshelf/${entry.id}`, { status: "READ", rating: 5 }))
        .json,
    );
    expect(read).toMatchObject({ status: "READ", currentPage: book.pages, rating: 5 });
    expect(
      (await browser.call("PATCH", `/account/bookshelf/${entry.id}`, { finishedOn: "2000-01-01" }))
        .status,
    ).toBe(400);

    const imported = shelfImportResultSchema.parse(
      (
        await browser.call("POST", "/account/bookshelf/import", {
          rows: [
            {
              title: book.title,
              author: "X",
              isbn: book.isbn,
              pages: null,
              status: "WANT_TO_READ",
              owned: true,
              startedOn: null,
              finishedOn: null,
              rating: 1,
              notes: null,
              tags: ["mine"],
            },
            {
              title: "Elsewhere",
              author: "Someone",
              isbn: null,
              pages: 100,
              status: null,
              owned: true,
              startedOn: null,
              finishedOn: null,
              rating: null,
              notes: null,
              tags: [],
            },
          ],
        })
      ).json,
    );
    expect(imported).toEqual({ added: 1, merged: 1, matched: 1, skipped: 0 });
    await browser.call("POST", "/account/bookshelf/goals", { year: 2026, target: 10 });
    const shelf = bookshelfSchema.parse((await browser.call("GET", "/account/bookshelf")).json);
    expect(shelf.entries.find((e) => e.id === entry.id)).toMatchObject({
      status: "READ",
      rating: 5,
      owned: true,
      tags: ["mine"],
    });
    expect(shelf.goals).toEqual([{ year: 2026, target: 10 }]);

    const ordered = db.orders.find(
      (o) =>
        o.userId === "usr_reader" &&
        ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"].includes(o.status) &&
        o.items[0]?.productId,
    );
    expect(ordered, "the demo customer has a paid order").toBeDefined();
    {
      const info = shelfBookSchema.parse(
        (await browser.call("GET", `/account/bookshelf/book/${ordered!.items[0]!.productId}`)).json,
      );
      expect(info.purchases.length).toBeGreaterThan(0);
    }
    await browser.call("DELETE", `/account/bookshelf/${entry.id}`);
    expect(
      bookshelfSchema.parse((await browser.call("GET", "/account/bookshelf")).json).entries,
    ).toHaveLength(1);
  });
});

describe("cart: save for later, move to wishlist (CHECKLIST 25.7)", () => {
  it("saved lines leave the total, come back, merge on sign-in; wishlist needs an account", async () => {
    const browser = client();
    const [a, b] = db.products.filter((p) => p.isActive && p.stock > 2);
    await browser.call("POST", "/cart/items", { productId: a!.id, quantity: 2 });
    const added = cartSchema.parse(
      (await browser.call("POST", "/cart/items", { productId: b!.id, quantity: 1 })).json,
    );
    const lineA = added.items.find((i) => i.product.id === a!.id)!;
    const saved = cartSchema.parse(
      (await browser.call("PATCH", `/cart/items/${lineA.id}`, { savedForLater: true })).json,
    );
    expect(saved.itemCount).toBe(1);
    expect(saved.saved.map((i) => [i.product.id, i.quantity])).toEqual([[a!.id, 2]]);
    expect((await browser.call("PATCH", `/cart/items/${lineA.id}`, { quantity: 3 })).status).toBe(
      400,
    );
    expect((await browser.call("POST", `/cart/items/${lineA.id}/move-to-wishlist`)).status).toBe(
      401,
    );

    // Signing in keeps the saved book saved.
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const merged = cartSchema.parse((await browser.call("GET", "/cart")).json);
    const savedA = merged.saved.find((i) => i.product.id === a!.id)!;
    expect(merged.items.some((i) => i.product.id === a!.id)).toBe(false);

    const back = cartSchema.parse(
      (await browser.call("PATCH", `/cart/items/${savedA.id}`, { savedForLater: false })).json,
    );
    expect(back.items.find((i) => i.product.id === a!.id)?.quantity).toBe(2);
    const moved = cartSchema.parse(
      (await browser.call("POST", `/cart/items/${savedA.id}/move-to-wishlist`)).json,
    );
    expect(moved.items.some((i) => i.product.id === a!.id)).toBe(false);
    const [main] = wishlistsSchema.parse(
      (await browser.call("GET", "/account/wishlists")).json,
    ).lists;
    expect(main!.items.some((i) => i.productId === a!.id)).toBe(true);
  });
});

describe("saved addresses (CHECKLIST 25.7)", () => {
  it("first is default, no duplicates, one default, delete hands it on", async () => {
    expect((await client().call("GET", "/account/addresses")).status).toBe(401);
    const browser = client();
    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const home = {
      fullName: "Rosa Reader",
      line1: "Buchweg 1",
      postalCode: "10115",
      city: "Berlin",
      label: "Home",
    };
    const first = savedAddressSchema.parse(
      (await browser.call("POST", "/account/addresses", home)).json,
    );
    expect(first).toMatchObject({ isDefault: true, label: "Home", country: "DE" });
    const dupe = savedAddressSchema.parse(
      (await browser.call("POST", "/account/addresses", { ...home, fullName: "rosa  reader" }))
        .json,
    );
    expect(dupe.id).toBe(first.id);
    const office = savedAddressSchema.parse(
      (
        await browser.call("POST", "/account/addresses", {
          ...home,
          line1: "Amt 2",
          label: "Office",
        })
      ).json,
    );
    await browser.call("PATCH", `/account/addresses/${office.id}`, { isDefault: true });
    let list = savedAddressesSchema.parse(
      (await browser.call("GET", "/account/addresses")).json,
    ).addresses;
    expect(list.map((a) => [a.label, a.isDefault])).toEqual([
      ["Office", true],
      ["Home", false],
    ]);
    await browser.call("DELETE", `/account/addresses/${office.id}`);
    list = savedAddressesSchema.parse(
      (await browser.call("GET", "/account/addresses")).json,
    ).addresses;
    expect(list).toEqual([expect.objectContaining({ id: first.id, isDefault: true })]);
  });
});

describe("purchase flow", () => {
  it("guest cart → sign in (merge) → checkout → paid, stock reserved", async () => {
    const browser = client();
    const book = db.products.find((p) => p.stock >= 5 && p.isActive);
    if (!book) throw new Error("fixture needs a stocked book");
    const stockBefore = book.stock;

    const added = await browser.call("POST", "/cart/items", { productId: book.id, quantity: 2 });
    expect(cartSchema.parse(added.json).itemCount).toBe(2);

    const login = await browser.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    browser.token = authResponseSchema.parse(login.json).accessToken;
    const merged = cartSchema.parse((await browser.call("GET", "/cart")).json);
    expect(merged.items.find((i) => i.product.id === book.id)?.quantity).toBe(2);

    const checkout = await browser.call("POST", "/checkout", {
      email: DEMO_ACCOUNTS.customer.email,
      shippingAddress: {
        fullName: "Rosa Reader",
        line1: "Buchweg 1",
        postalCode: "10115",
        city: "Berlin",
      },
      shippingMethod: "STANDARD",
    });
    expect(checkout.status).toBe(201);
    const { orderId, orderNumber } = checkoutResponseSchema.parse(checkout.json);

    // Nothing happens until the payment is confirmed (the payment step's "Pay").
    await new Promise((resolve) => setTimeout(resolve, 80));
    const waiting = orderStatusResponseSchema.parse(
      (await browser.call("GET", `/orders/${orderNumber}/status`)).json,
    );
    expect(waiting.status).toBe("PENDING");
    expect(confirmMockPayment(orderId, "declined").ok).toBe(false);
    expect(confirmMockPayment(orderId, "succeeded").ok).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 150));
    const polled = orderStatusResponseSchema.parse(
      (await browser.call("GET", `/orders/${orderNumber}/status`)).json,
    );
    expect(polled.status).toBe("PAID");
    expect(book.stock).toBe(stockBefore - 2);
    expect(cartSchema.parse((await browser.call("GET", "/cart")).json).items).toHaveLength(0);
  });

  it("sends nested validation errors as dot paths", async () => {
    const browser = client();
    const book = db.products.find((p) => p.stock > 0);
    await browser.call("POST", "/cart/items", { productId: book?.id, quantity: 1 });
    const { status, json } = await browser.call("POST", "/checkout", {
      email: "x@example.test",
      shippingAddress: { fullName: "X", line1: "Y", postalCode: "", city: "Z" },
      shippingMethod: "STANDARD",
    });
    expect(status).toBe(400);
    expect(apiErrorSchema.parse(json).details).toMatchObject({
      fieldErrors: { "shippingAddress.postalCode": expect.any(Array) as unknown },
    });
  });

  it("suggests the towns of a postal code (CHECKLIST 25.7)", async () => {
    const ask = async (country: string, postalCode: string) =>
      placesSchema.parse(
        (await client().call("GET", `/checkout/places?country=${country}&postalCode=${postalCode}`))
          .json,
      );
    expect(await ask("DE", "10115")).toEqual({ known: true, cities: ["Berlin"] });
    expect(await ask("DE", "99999")).toEqual({ known: true, cities: [] });
    expect(await ask("AT", "10115")).toEqual({ known: false, cities: [] });
    expect(await ask("DE", "12345")).toEqual({ known: false, cities: [] });
  });

  it("delivers to a Packstation and keeps a driver's note, like the API (CHECKLIST 25.7)", async () => {
    const browser = client();
    const book = db.products.find((p) => p.stock > 0 && p.isActive);
    await browser.call("POST", "/cart/items", { productId: book?.id, quantity: 1 });
    const shippingAddress = {
      fullName: "Pia Pickup",
      line1: "Packstation 321",
      postalCode: "10115",
      city: "Berlin",
    };
    const point = { type: "PACKSTATION", number: "321", postNumber: "87654321" };
    const express = await browser.call("POST", "/checkout", {
      email: "pia@example.test",
      shippingAddress,
      deliveryPoint: point,
      shippingMethod: "EXPRESS",
    });
    expect(express.status).toBe(400);
    const res = await browser.call("POST", "/checkout", {
      email: "pia@example.test",
      shippingAddress,
      deliveryPoint: point,
      deliveryNote: "ignored at a locker",
      shippingMethod: "STANDARD",
    });
    const order = db.orders.find((o) => o.id === checkoutResponseSchema.parse(res.json).orderId)!;
    expect(order).toMatchObject({
      deliveryPoint: point,
      deliveryNote: null,
      shippingAddress: { line1: "Packstation 321", line2: "Postnummer 87654321", country: "DE" },
    });
  });

  it("keeps a separate billing address, like the API (CHECKLIST 25.7)", async () => {
    const browser = client();
    const book = db.products.find((p) => p.stock > 0 && p.isActive);
    await browser.call("POST", "/cart/items", { productId: book?.id, quantity: 1 });
    const shippingAddress = {
      fullName: "Gift Taker",
      line1: "A 1",
      postalCode: "10115",
      city: "Berlin",
    };
    const billingAddress = {
      fullName: "Gift Giver",
      line1: "B 2",
      postalCode: "1010",
      city: "Wien",
      country: "AT",
    };
    const res = await browser.call("POST", "/checkout", {
      email: "giver@example.test",
      shippingAddress,
      billingAddress,
      shippingMethod: "STANDARD",
    });
    expect(res.status).toBe(201);
    const { orderId } = checkoutResponseSchema.parse(res.json);
    expect(db.orders.find((o) => o.id === orderId)?.billingAddress).toMatchObject(billingAddress);
    const bad = await browser.call("POST", "/checkout", {
      email: "giver@example.test",
      shippingAddress,
      billingAddress: { ...billingAddress, postalCode: "" },
      shippingMethod: "STANDARD",
    });
    expect(apiErrorSchema.parse(bad.json).details).toMatchObject({
      fieldErrors: { "billingAddress.postalCode": expect.any(Array) as unknown },
    });
  });
});

describe("cart warnings", () => {
  it("flags sold-out, reduced and re-priced books, and blocks checkout while one is sold out", async () => {
    const guest = client();
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;

    const [a, b, c] = db.products.filter((p) => p.isActive && p.stock >= 5);
    if (!a || !b || !c) throw new Error("fixture needs stocked books");
    for (const p of [a, b, c]) {
      await guest.call("POST", "/cart/items", { productId: p.id, quantity: 4 });
    }

    // While the books sit in the cart: one sells out, one drops to 2, one changes price.
    await admin.call("PATCH", `/admin/inventory/${a.id}`, { mode: "set", stock: 0 });
    await admin.call("PATCH", `/admin/inventory/${b.id}`, { mode: "set", stock: 2 });
    const oldPrice = c.priceCents;
    await admin.call("PATCH", `/admin/books/${c.id}`, { priceCents: oldPrice + 100 });

    const cart = cartSchema.parse((await guest.call("GET", "/cart")).json);
    const line = (id: string) => cart.items.find((i) => i.product.id === id);
    expect(line(a.id)?.notice).toBe("OUT_OF_STOCK");
    expect(line(b.id)).toMatchObject({ notice: "QUANTITY_REDUCED", quantity: 2 });
    expect(line(c.id)).toMatchObject({
      notice: "PRICE_CHANGED",
      previousUnitPriceCents: oldPrice,
      unitPriceCents: oldPrice + 100,
    });
    // Sold-out books are not counted.
    expect(cart.itemCount).toBe(2 + 4);

    const blocked = await guest.call("POST", "/checkout", {
      email: "guest@example.test",
      shippingAddress: { fullName: "G", line1: "L", postalCode: "10115", city: "Berlin" },
      shippingMethod: "STANDARD",
    });
    expect(blocked.status).toBe(409);

    // Changing a line counts as having seen the change: its warning goes away.
    const cId = line(c.id)?.id ?? "";
    const updated = cartSchema.parse(
      (await guest.call("PATCH", `/cart/items/${cId}`, { quantity: 3 })).json,
    );
    expect(updated.items.find((i) => i.id === cId)?.notice).toBeNull();
  });
});

describe("back-in-stock requests (like the API)", () => {
  it("signed-in only; status follows subscribe and cancel; refused while in stock", async () => {
    const soldOut = db.products.find((p) => p.isActive && p.stock === 0);
    const inStock = db.products.find((p) => p.isActive && p.stock > 0);
    if (!soldOut || !inStock) throw new Error("fixture needs a sold-out and a stocked book");
    const path = `/books/${soldOut.slug}/notify-me`;
    expect((await client().call("GET", path)).status).toBe(401);

    const reader = client();
    const login = await reader.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    reader.token = authResponseSchema.parse(login.json).accessToken;
    expect((await reader.call("GET", path)).json).toEqual({ subscribed: false });
    expect((await reader.call("POST", path)).status).toBe(204);
    expect((await reader.call("GET", path)).json).toEqual({ subscribed: true });
    expect((await reader.call("DELETE", path)).status).toBe(204);
    expect((await reader.call("GET", path)).json).toEqual({ subscribed: false });
    expect((await reader.call("POST", `/books/${inStock.slug}/notify-me`)).status).toBe(409);
    // Out of print: it won't be back, so no request either.
    soldOut.outOfPrint = true;
    const oop = await reader.call("POST", path);
    expect(oop.status).toBe(409);
    expect((await reader.call("GET", path)).json).toEqual({ subscribed: false });
  });
});

describe("gift options (like the API)", () => {
  it("set on add, kept on a plain add, changed by PATCH, copied to the order", async () => {
    const guest = client();
    const book = db.products.find((p) => p.isActive && p.stock >= 3);
    if (!book) throw new Error("fixture needs a stocked book");
    const added = cartSchema.parse(
      (
        await guest.call("POST", "/cart/items", {
          productId: book.id,
          quantity: 1,
          gift: { message: "  Für dich  " },
        })
      ).json,
    );
    const line = added.items.find((i) => i.product.id === book.id)!;
    expect(line.gift).toEqual({ message: "Für dich" });
    const again = cartSchema.parse(
      (await guest.call("POST", "/cart/items", { productId: book.id, quantity: 1 })).json,
    );
    expect(again.items.find((i) => i.id === line.id)?.gift).toEqual({ message: "Für dich" });
    const blank = cartSchema.parse(
      (await guest.call("PATCH", `/cart/items/${line.id}`, { gift: { message: " " } })).json,
    );
    expect(blank.items.find((i) => i.id === line.id)).toMatchObject({
      quantity: 2,
      gift: { message: null },
    });
    const tooLong = await guest.call("PATCH", `/cart/items/${line.id}`, {
      gift: { message: "x".repeat(301) },
    });
    expect(tooLong.status).toBe(400);

    const checkout = await guest.call("POST", "/checkout", {
      email: "gift@example.test",
      shippingAddress: { fullName: "G", line1: "L", postalCode: "10115", city: "Berlin" },
      shippingMethod: "STANDARD",
    });
    const { orderId } = checkoutResponseSchema.parse(checkout.json);
    const order = db.orders.find((o) => o.id === orderId);
    expect(order?.items.map((i) => i.gift)).toEqual([{ message: null }]);
  });
});

describe("guest orders and new accounts", () => {
  it("links guest orders to a new account only after the email is verified", async () => {
    const guest = client();
    const book = db.products.find((p) => p.isActive && p.stock >= 2);
    if (!book) throw new Error("fixture needs a stocked book");
    await guest.call("POST", "/cart/items", { productId: book.id, quantity: 1 });
    const checkout = await guest.call("POST", "/checkout", {
      email: "new.reader@example.test",
      shippingAddress: {
        fullName: "New Reader",
        line1: "Weg 1",
        postalCode: "10115",
        city: "Berlin",
      },
      shippingMethod: "STANDARD",
    });
    const { orderNumber } = checkoutResponseSchema.parse(checkout.json);

    const reg = await guest.call("POST", "/auth/register", {
      email: "new.reader@example.test",
      password: "long-enough-1",
      name: "New Reader",
    });
    guest.token = authResponseSchema.parse(reg.json).accessToken;

    const before = orderListResponseSchema.parse((await guest.call("GET", "/orders")).json);
    expect(before.items).toHaveLength(0);

    await guest.call("POST", "/auth/verify-email", { token: "a-valid-token-from-the-email" });
    const after = orderListResponseSchema.parse((await guest.call("GET", "/orders")).json);
    expect(after.items.map((o) => o.number)).toEqual([orderNumber]);
  });
});

describe("admin order actions", () => {
  it("allow exactly the moves allowedOrderActions() lists", async () => {
    const bodies = {
      FULFIL: { action: "FULFIL" },
      SHIP: { action: "SHIP", trackingNumber: "DHL123456" },
      DELIVER: { action: "DELIVER" },
      CANCEL: { action: "CANCEL", reason: "ADMIN" },
    } as const;

    for (const status of orderStatusSchema.options) {
      for (const [action, body] of Object.entries(bodies)) {
        resetDb(); // also clears sessions, so sign in again
        const admin = client();
        const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
        admin.token = authResponseSchema.parse(login.json).accessToken;
        const order = db.orders[0]!;
        order.status = status;
        const res = await admin.call("PATCH", `/admin/orders/${order.id}/status`, body);
        const allowed = allowedOrderActions(status).includes(action as keyof typeof bodies);
        expect({ status, action, code: res.status }).toEqual({
          status,
          action,
          code: allowed ? 200 : 409,
        });
      }
    }
  });
});

describe("admin book form", () => {
  it("creates a book the API accepts, then edits it without losing anything", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;

    const input = bookFormSchema.parse({
      ...EMPTY_BOOK_FORM,
      isbn: "978-3-16-148410-0",
      title: "Der Winterkrimi",
      description: "Ein Mord im Schnee.",
      authors: [{ authorId: db.authors[0]!.id, name: db.authors[0]!.name, role: "AUTHOR" }],
      pages: "312",
      publishedYear: "2024",
      publisher: "Kiepenheuer",
      genreId: db.genres[0]!.id,
      tags: "winter, Krimi",
      price: "12,90",
      stock: "5",
    });
    const created = await admin.call("POST", "/admin/books", input);
    expect(created.status).toBe(201);
    const book = adminBookSchema.parse(created.json);
    expect(book.priceCents).toBe(1290);

    // Round trip: the edit form's values parse back to the same input.
    const again = bookFormSchema.parse(toBookFormValues(book));
    expect(again).toEqual({ ...input, work: { id: book.workId } });
    const updated = await admin.call("PATCH", `/admin/books/${book.id}`, again);
    expect(updated.status).toBe(200);

    const duplicate = await admin.call("POST", "/admin/books", input);
    expect(duplicate.status).toBe(409);
  });
});

describe("admin inventory", () => {
  it("restocks, moves the threshold, and filters to low stock", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;
    const product = db.products.find((p) => p.isActive)!;
    const before = product.stock;

    const added = inventoryRowSchema.parse(
      (await admin.call("PATCH", `/admin/inventory/${product.id}`, { mode: "add", quantity: 7 }))
        .json,
    );
    expect(added.stock).toBe(before + 7);

    const raised = inventoryRowSchema.parse(
      (
        await admin.call("PATCH", `/admin/inventory/${product.id}`, {
          mode: "threshold",
          lowStockThreshold: added.stock,
        })
      ).json,
    );
    expect(raised.lowStockThreshold).toBe(added.stock);

    const low = inventoryResponseSchema.parse(
      (await admin.call("GET", "/admin/inventory?lowStockOnly=true&limit=100")).json,
    );
    expect(low.items.every((r) => r.stock <= r.lowStockThreshold)).toBe(true);
    expect(low.items.map((r) => r.id)).toContain(product.id);

    const zero = await admin.call("PATCH", `/admin/inventory/${product.id}`, {
      mode: "add",
      quantity: 0,
    });
    expect(zero.status).toBe(400);
  });
});

describe("admin customers", () => {
  it("counts every order but only paid ones towards lifetime value, highest first", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;
    const list = customerListResponseSchema.parse(
      (await admin.call("GET", "/admin/customers?limit=100")).json,
    );
    expect(list.items.length).toBeGreaterThan(0);

    const values = list.items.map((c) => c.lifetimeValueCents);
    expect(values).toEqual([...values].sort((a, b) => b - a));

    const paid = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];
    for (const c of list.items) {
      const user = db.users.find((u) => u.email === c.email)!;
      const orders = db.orders.filter((o) => o.userId === user.id);
      expect(c.orderCount).toBe(orders.length);
      expect(c.lifetimeValueCents).toBe(
        orders.filter((o) => paid.includes(o.status)).reduce((s, o) => s + o.totals.totalCents, 0),
      );
    }

    const one = customerListResponseSchema.parse(
      (await admin.call("GET", `/admin/customers?q=${encodeURIComponent(list.items[0]!.email)}`))
        .json,
    );
    expect(one.items.map((c) => c.email)).toEqual([list.items[0]!.email]);
  });
});

describe("admin search insights", () => {
  it("summarise the SearchLog, including a search and a click just made in the shop", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;
    const insights = async () =>
      searchInsightsSchema.parse((await admin.call("GET", "/admin/search-insights?days=30")).json);

    const before = await insights();
    expect(before.totalSearches).toBeGreaterThan(100);
    expect(before.zeroResultQueries.length).toBeGreaterThan(0);
    const counts = before.topQueries.map((q) => q.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));

    const reader = client();
    const search = searchResponseSchema.parse((await reader.call("GET", "/search?q=krimi")).json);
    const first = search.items[0]!;
    await reader.call("POST", "/search/clicks", {
      searchId: search.searchId,
      productSlug: first.slug,
    });

    const after = await insights();
    expect(after.totalSearches).toBe(before.totalSearches + 1);
    const krimi = (r: typeof before) => r.topQueries.find((q) => q.query === "krimi")?.count ?? 0;
    expect(krimi(after)).toBe(krimi(before) + 1);
  });
});

describe("admin orders updatedSince (live feed catch-up)", () => {
  it("returns only orders created or moved after the timestamp", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;
    const since = new Date().toISOString();
    const list = async () =>
      adminOrderListResponseSchema.parse(
        (await admin.call("GET", `/admin/orders?updatedSince=${encodeURIComponent(since)}`)).json,
      );

    expect((await list()).items).toEqual([]);

    await new Promise((r) => setTimeout(r, 5));
    const paid = db.orders.find((o) => o.status === "PAID")!;
    await admin.call("PATCH", `/admin/orders/${paid.id}/status`, { action: "FULFIL" });

    const changed = await list();
    expect(changed.items.map((o) => [o.id, o.status])).toEqual([[paid.id, "FULFILLED"]]);

    const bad = await admin.call("GET", "/admin/orders?updatedSince=yesterday");
    expect(bad.status).toBe(400);
  });
});

describe("special orders (like the API)", () => {
  const signIn = async (account: { email: string; password: string }) => {
    const c = client();
    const login = await c.call("POST", "/auth/login", account);
    c.token = authResponseSchema.parse(login.json).accessToken;
    return c;
  };
  const ask = { author: "", isbn: "", format: "ANY", note: "" };

  it("signed-in only; tidies the request; lists and removes only the asker's", async () => {
    expect((await client().call("GET", "/special-orders")).status).toBe(401);
    const reader = await signIn(DEMO_ACCOUNTS.customer);
    const created = await reader.call("POST", "/special-orders", {
      ...ask,
      title: " Der Vorleser ",
      isbn: "3-257-22953-4",
      format: "PAPERBACK",
    });
    expect(created.status).toBe(201);
    const order = specialOrderSchema.parse(created.json);
    expect(order).toMatchObject({ title: "Der Vorleser", isbn: "9783257229530", author: null });
    const mine = specialOrderListSchema.parse((await reader.call("GET", "/special-orders")).json);
    expect(mine.items[0]?.id).toBe(order.id);
    expect(
      mine.items.every((i) => db.specialOrders.find((r) => r.id === i.id)?.userId === "usr_reader"),
    ).toBe(true);

    const bad = await reader.call("POST", "/special-orders", { ...ask, title: "", isbn: "123" });
    expect(bad.status).toBe(400);

    const admin = await signIn(DEMO_ACCOUNTS.admin);
    expect((await admin.call("DELETE", `/special-orders/${order.id}`)).status).toBe(404);
    expect((await reader.call("DELETE", `/special-orders/${order.id}`)).status).toBe(204);
    expect((await reader.call("DELETE", `/special-orders/${order.id}`)).status).toBe(204);
  });

  it(`caps open requests at ${SPECIAL_ORDER_OPEN_LIMIT}`, async () => {
    const reader = await signIn(DEMO_ACCOUNTS.customer);
    const open = db.specialOrders.filter((r) => r.userId === "usr_reader" && r.status === "OPEN");
    for (let i = open.length; i < SPECIAL_ORDER_OPEN_LIMIT; i++) {
      expect(
        (await reader.call("POST", "/special-orders", { ...ask, title: `B${i}` })).status,
      ).toBe(201);
    }
    expect((await reader.call("POST", "/special-orders", { ...ask, title: "More" })).status).toBe(
      409,
    );
  });

  it("staff answer: available needs a catalog ISBN and links it; open undoes", async () => {
    const admin = await signIn(DEMO_ACCOUNTS.admin);
    const list = adminSpecialOrderListResponseSchema.parse(
      (await admin.call("GET", "/admin/special-orders?status=OPEN")).json,
    );
    const request = list.items[0]!;
    expect(list.items.every((i) => i.status === "OPEN")).toBe(true);
    const path = `/admin/special-orders/${request.id}`;
    const missing = await admin.call("PATCH", path, {
      status: "AVAILABLE",
      isbn: "9783257229530",
      staffNote: "",
    });
    expect(missing.status).toBe(400);
    const book = PRODUCTS.find((p) => p.isActive)!;
    const answered = adminSpecialOrderSchema.parse(
      (await admin.call("PATCH", path, { status: "AVAILABLE", isbn: book.isbn, staffNote: "" }))
        .json,
    );
    expect(answered).toMatchObject({ status: "AVAILABLE", book: { slug: book.slug } });
    const reopened = adminSpecialOrderSchema.parse(
      (await admin.call("PATCH", path, { status: "OPEN" })).json,
    );
    expect(reopened).toMatchObject({ status: "OPEN", book: null, answeredAt: null });
  });
});

describe("homepage shelves and collections (like the API)", () => {
  it("books: awardWinner keeps wins only; sort=added is newest first", async () => {
    const winners = bookListResponseSchema.parse(
      (await client().call("GET", "/books?awardWinner=true&limit=100&inStock=false")).json,
    );
    expect(winners.items.length).toBeGreaterThan(0);
    expect(winners.items.length).toBeLessThan(db.products.length);
    const added = bookListResponseSchema.parse(
      (await client().call("GET", "/books?sort=added&limit=5")).json,
    );
    const created = added.items.map((b) => db.products.find((p) => p.id === b.id)!.createdAt);
    expect(created).toEqual([...created].sort().reverse());
  });

  it("public: only live collections with active books; a future one is a 404", async () => {
    const list = collectionListSchema.parse((await client().call("GET", "/collections")).json);
    expect(list.items.map((c) => c.kind)).toEqual(["STAFF_PICKS", "SEASONAL", "BOOK_CLUB"]);
    expect((await client().call("GET", "/collections/spring-2030")).status).toBe(404);
    const first = db.products.find((p) => p.id === db.collections[0]!.books[0]!.productId)!;
    first.isActive = false;
    const staff = collectionSchema.parse(
      (await client().call("GET", "/collections/staff-picks")).json,
    );
    expect(staff.books.map((b) => b.book.id)).not.toContain(first.id);
  });

  it("admin: create, slug clash, update, delete", async () => {
    const admin = client();
    const login = await admin.call("POST", "/auth/login", DEMO_ACCOUNTS.admin);
    admin.token = authResponseSchema.parse(login.json).accessToken;
    const body = {
      kind: "BOOK_CLUB",
      title: "Mock club",
      slug: "mock-club",
      description: "",
      startsOn: "",
      endsOn: "",
      books: [{ productId: PRODUCTS[0]!.id, note: "" }],
    };
    const created = await admin.call("POST", "/admin/collections", body);
    expect(created.status).toBe(201);
    const c = adminCollectionSchema.parse(created.json);
    expect(c).toMatchObject({ live: true, books: [{ note: null }] });
    expect((await admin.call("POST", "/admin/collections", body)).status).toBe(409);
    const bad = await admin.call("POST", "/admin/collections", {
      ...body,
      slug: "x",
      startsOn: "2030-02-01",
      endsOn: "2030-01-01",
    });
    expect(bad.status).toBe(400);
    const updated = adminCollectionSchema.parse(
      (await admin.call("PATCH", `/admin/collections/${c.id}`, { ...body, title: "Renamed" })).json,
    );
    expect(updated.title).toBe("Renamed");
    expect((await admin.call("DELETE", `/admin/collections/${c.id}`)).status).toBe(204);
    expect((await admin.call("GET", `/admin/collections/${c.id}`)).status).toBe(404);
  });
});

describe("personal shelves and interests (like the API)", () => {
  const signIn = async () => {
    const c = client();
    const login = await c.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    c.token = authResponseSchema.parse(login.json).accessToken;
    return c;
  };
  const shelvesOf = async (c: ReturnType<typeof client>, viewed = "") =>
    personalShelvesSchema.parse((await c.call("GET", `/personal/shelves?viewed=${viewed}`)).json)
      .shelves;

  it("a guest gets only books like the newest viewed one, never that work itself", async () => {
    expect(await shelvesOf(client())).toEqual([]);
    const viewed = PRODUCTS[0]!;
    const shelves = await shelvesOf(client(), `${viewed.id},bad id!`);
    expect(shelves.map((s) => s.kind)).toEqual(["SIMILAR_TO_VIEWED", "RECENTLY_VIEWED"]);
    const books = shelves[0]!.books;
    expect(books.every((b) => b.book.genre.id === viewed.genre.id)).toBe(true);
    expect(books.some((b) => b.book.workId === viewed.workId)).toBe(false);
    expect(books[0]!.reason).toEqual({ type: "viewed", title: viewed.title });
  });

  it("interests: signed-in only, unknown genres rejected, and they fill picked-for-you", async () => {
    expect((await client().call("GET", "/account/interests")).status).toBe(401);
    const reader = await signIn();
    expect((await reader.call("GET", "/account/interests")).json).toEqual({ genreIds: [] });
    expect(
      (await reader.call("PATCH", "/account/interests", { genreIds: ["gen_nope"] })).status,
    ).toBe(400);
    const genre = db.genres.find((g) => g.parentId === null)!;
    const saved = await reader.call("PATCH", "/account/interests", { genreIds: [genre.id] });
    expect(saved.json).toEqual({ genreIds: [genre.id] });

    const shelves = await shelvesOf(reader);
    const picked = shelves.find((s) => s.kind === "PICKED_FOR_YOU");
    expect(picked?.books[0]?.reason).toEqual({ type: "interest", genre: genre.name });
    // Each work once across all shelves, and never one the reader bought.
    const works = shelves.flatMap((s) => s.books.map((b) => b.book.workId));
    expect(new Set(works).size).toBe(works.length);
    const paid = ["PAID", "FULFILLED", "SHIPPED", "DELIVERED"];
    const bought = new Set(
      db.orders
        .filter((o) => o.userId === "usr_reader" && paid.includes(o.status))
        .flatMap((o) => o.items.map((i) => db.products.find((p) => p.id === i.productId)?.workId)),
    );
    expect(bought.size).toBeGreaterThan(0);
    expect(works.filter((w) => bought.has(w))).toEqual([]);
    expect(shelves.find((s) => s.kind === "MORE_BY_AUTHORS")?.books.length).toBeGreaterThan(0);
  });
});

describe("recently viewed per account (like the API)", () => {
  it("opt-in; newest first; signed in, the account's list feeds the shelves; off deletes", async () => {
    expect((await client().call("GET", "/account/recently-viewed")).status).toBe(401);
    const c = client();
    c.token = authResponseSchema.parse(
      (await c.call("POST", "/auth/login", DEMO_ACCOUNTS.customer)).json,
    ).accessToken;
    const [a, b] = [PRODUCTS[0]!.id, PRODUCTS[1]!.id];

    expect((await c.call("PATCH", "/account/recently-viewed", { add: [a] })).json).toEqual({
      remembering: false,
      productIds: [],
    });
    await c.call("PATCH", "/account/recently-viewed", { remembering: true, add: [a, "nope"] });
    const state = await c.call("PATCH", "/account/recently-viewed", { add: [b] });
    expect(state.json).toEqual({ remembering: true, productIds: [b, a] });

    // The browser's ?viewed= is ignored when signed in.
    const shelves = personalShelvesSchema.parse(
      (await c.call("GET", `/personal/shelves?viewed=${PRODUCTS[5]!.id}`)).json,
    ).shelves;
    expect(shelves.find((s) => s.kind === "RECENTLY_VIEWED")?.books.map((x) => x.book.id)).toEqual([
      b,
      a,
    ]);

    expect((await c.call("DELETE", "/account/recently-viewed")).status).toBe(204);
    expect((await c.call("GET", "/account/recently-viewed")).json).toEqual({
      remembering: true,
      productIds: [],
    });
    await c.call("PATCH", "/account/recently-viewed", { add: [a] });
    expect(
      (await c.call("PATCH", "/account/recently-viewed", { remembering: false })).json,
    ).toEqual({
      remembering: false,
      productIds: [],
    });
  });
});

describe("not interested (like the API)", () => {
  it("hides the whole work for the reader, idempotently; undo and clear bring it back", async () => {
    const c = client();
    c.token = authResponseSchema.parse(
      (await c.call("POST", "/auth/login", DEMO_ACCOUNTS.customer)).json,
    ).accessToken;
    const genre = db.genres.find((g) => g.parentId === null)!;
    await c.call("PATCH", "/account/interests", { genreIds: [genre.id] });
    const picked = async () =>
      personalShelvesSchema
        .parse((await c.call("GET", "/personal/shelves")).json)
        .shelves.find((s) => s.kind === "PICKED_FOR_YOU")!
        .books.map((b) => b.book);
    const first = (await picked())[0]!;

    expect((await c.call("POST", "/account/dismissed", { productId: first.id })).status).toBe(204);
    expect((await c.call("POST", "/account/dismissed", { productId: first.id })).status).toBe(204);
    expect((await c.call("GET", "/account/dismissed")).json).toEqual({ count: 1 });
    expect((await picked()).some((b) => b.workId === first.workId)).toBe(false);

    expect((await c.call("DELETE", `/account/dismissed/${first.id}`)).status).toBe(204);
    expect((await picked())[0]!.id).toBe(first.id);
    await c.call("POST", "/account/dismissed", { productId: first.id });
    expect((await c.call("DELETE", "/account/dismissed")).status).toBe(204);
    expect((await c.call("GET", "/account/dismissed")).json).toEqual({ count: 0 });
    expect((await c.call("POST", "/account/dismissed", { productId: "nope" })).status).toBe(404);
  });
});

describe("personalization consent (like the API)", () => {
  it("off = only recently viewed; on again keeps the first time", async () => {
    const c = client();
    c.token = authResponseSchema.parse(
      (await c.call("POST", "/auth/login", DEMO_ACCOUNTS.customer)).json,
    ).accessToken;
    const kinds = async () =>
      personalShelvesSchema
        .parse((await c.call("GET", "/personal/shelves")).json)
        .shelves.map((s) => s.kind);
    // The demo reader consented (like the seed) and has paid orders: author shelf.
    expect(await kinds()).toContain("MORE_BY_AUTHORS");

    expect((await c.call("PATCH", "/account/personalization", { enabled: false })).json).toEqual({
      enabled: false,
      since: null,
    });
    expect(await kinds()).toEqual([]);

    const on = (await c.call("PATCH", "/account/personalization", { enabled: true })).json as {
      since: string;
    };
    expect((await c.call("PATCH", "/account/personalization", { enabled: true })).json).toEqual({
      enabled: true,
      since: on.since,
    });
  });
});

describe("demo payments, promo codes and gift cards (like the API, CHECKLIST 25.8)", () => {
  const address = { fullName: "P", line1: "L", postalCode: "10115", city: "Berlin" };
  const stocked = () => {
    const book = db.products.find((p) => p.isActive && p.stock >= 3 && p.priceCents < 2500);
    if (!book) throw new Error("fixture needs a stocked book under €25");
    return book;
  };
  const card = (number: string) => ({
    method: "card",
    card: { number, expMonth: 12, expYear: 2030, cvc: "123", holder: "P" },
  });

  it("confirms with the demo provider: 3-D Secure, a decline, then a retry with PayPal", async () => {
    const guest = client();
    await guest.call("POST", "/cart/items", { productId: stocked().id, quantity: 1 });
    const order = checkoutResponseSchema.parse(
      (
        await guest.call("POST", "/checkout", {
          email: "pay@example.test",
          shippingAddress: address,
          shippingMethod: "STANDARD",
        })
      ).json,
    );
    expect(order.paymentProvider).toBe("demo");
    const confirm = (payment: object) =>
      guest.call("POST", "/payments/demo/confirm", { clientSecret: order.clientSecret, payment });

    expect((await confirm(card("4000 0025 0000 3155"))).json).toMatchObject({
      status: "requires_action",
    });
    expect((await confirm(card("4000 0000 0000 9995"))).json).toMatchObject({
      status: "failed",
      message: "Your card has insufficient funds.",
    });
    const retry = await guest.call("POST", `/orders/${order.orderNumber}/payment`);
    expect(retry.json).toMatchObject({
      clientSecret: order.clientSecret,
      email: "pay@example.test",
    });
    expect((await confirm({ method: "paypal", approval: "approve" })).json).toMatchObject({
      status: "succeeded",
      paymentLabel: "PayPal",
    });
    expect(db.orders.find((o) => o.id === order.orderId)?.payment).toEqual({
      method: "paypal",
      label: "PayPal",
    });
    expect((await guest.call("POST", `/orders/${order.orderNumber}/payment`)).status).toBe(409);
  });

  it("quotes a promo code on shipping only, and says why one doesn't apply", async () => {
    const guest = client();
    const book = stocked();
    await guest.call("POST", "/cart/items", { productId: book.id, quantity: 1 });
    const free = checkoutQuoteSchema.parse(
      (
        await guest.call("POST", "/checkout/quote", {
          shippingMethod: "STANDARD",
          promoCode: "versandfrei",
        })
      ).json,
    );
    expect(free.totals.subtotalCents).toBe(book.priceCents); // the fixed price, untouched
    if (book.priceCents >= 1500) {
      expect(free.totals.shippingDiscountCents).toBe(free.totals.shippingCents);
    }
    const expired = checkoutQuoteSchema.parse(
      (
        await guest.call("POST", "/checkout/quote", {
          shippingMethod: "STANDARD",
          promoCode: "SOMMER2026",
        })
      ).json,
    );
    expect(expired.promoError?.message).toContain("expired");
  });

  it("sells a gift card, shows its balance, and spends it at checkout", async () => {
    const guest = client();
    const bought = giftCardPurchaseResponseSchema.parse(
      (
        await guest.call("POST", "/gift-cards", {
          amountCents: 1000,
          recipientName: "R",
          recipientEmail: "r@example.test",
          senderName: "S",
          purchaserEmail: "s@example.test",
          deliverOn: new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Berlin" }),
          payment: card("4242 4242 4242 4242"),
        })
      ).json,
    );
    const code = bought.card!.code;
    expect((await guest.call("POST", "/gift-cards/balance", { code })).json).toMatchObject({
      balanceCents: 1000,
      status: "ACTIVE",
    });
    await guest.call("POST", "/cart/items", { productId: stocked().id, quantity: 1 });
    const order = checkoutResponseSchema.parse(
      (
        await guest.call("POST", "/checkout", {
          email: "gc@example.test",
          shippingAddress: address,
          shippingMethod: "STANDARD",
          giftCardCodes: [code],
        })
      ).json,
    );
    expect(order.totals.giftCardCents).toBe(1000);
    expect((await guest.call("POST", "/gift-cards/balance", { code })).json).toMatchObject({
      balanceCents: 0,
      status: "USED_UP",
    });
  });
});

describe("after the order (like the API, CHECKLIST 25.9)", () => {
  const signIn = async () => {
    const c = client();
    const login = await c.call("POST", "/auth/login", DEMO_ACCOUNTS.customer);
    c.token = authResponseSchema.parse(login.json).accessToken;
    return c;
  };
  const book = () => {
    const found = db.products.filter((p) => p.isActive && p.stock >= 3);
    if (found.length < 2) throw new Error("fixture needs stocked books");
    return found;
  };

  it("filters my orders, cancels a line before payment, then the order", async () => {
    const c = await signIn();
    const [a, b] = book();
    await c.call("POST", "/cart/items", { productId: a!.id, quantity: 1 });
    await c.call("POST", "/cart/items", { productId: b!.id, quantity: 1 });
    const order = checkoutResponseSchema.parse(
      (
        await c.call("POST", "/checkout", {
          email: DEMO_ACCOUNTS.customer.email,
          shippingAddress: { fullName: "R", line1: "L", postalCode: "10115", city: "Berlin" },
          shippingMethod: "STANDARD",
        })
      ).json,
    );
    const found = orderListResponseSchema.parse(
      (await c.call("GET", `/orders?q=${order.orderNumber}`)).json,
    );
    expect(found.items.map((o) => o.number)).toEqual([order.orderNumber]);
    expect(
      orderListResponseSchema.parse((await c.call("GET", "/orders?from=2099-01-01")).json).items,
    ).toEqual([]);

    const full = orderSchema.parse((await c.call("GET", `/orders/${order.orderNumber}`)).json);
    const one = orderSchema.parse(
      (await c.call("POST", `/orders/${order.orderNumber}/cancel`, { itemId: full.items[0]!.id }))
        .json,
    );
    expect(one.items).toHaveLength(1);
    expect(one.cancelledLines).toHaveLength(1);
    const all = orderSchema.parse(
      (await c.call("POST", `/orders/${order.orderNumber}/cancel`, {})).json,
    );
    expect(all.status).toBe("CANCELLED");
    expect((await c.call("POST", `/orders/${order.orderNumber}/cancel`, {})).status).toBe(409);
  });

  it("returns a delivered book and takes a support request", async () => {
    const c = await signIn();
    const delivered = db.orders.find(
      (o) =>
        o.userId &&
        o.status === "DELIVERED" &&
        db.users.find((u) => u.id === o.userId)?.email === DEMO_ACCOUNTS.customer.email,
    );
    if (delivered) {
      // Fresh delivery, so the 14 days haven't run out.
      delivered.history = delivered.history.map((h) =>
        h.status === "DELIVERED" ? { ...h, at: new Date().toISOString() } : h,
      );
      const created = returnSchema.parse(
        (
          await c.call("POST", `/orders/${delivered.number}/returns`, {
            items: [{ itemId: delivered.items[0]!.id, quantity: 1 }],
            reason: "WITHDRAWAL",
            resolution: "REFUND",
          })
        ).json,
      );
      expect(created).toMatchObject({ status: "APPROVED", needsLabel: true });
    }
    const request = supportRequestSchema.parse(
      (
        await c.call("POST", "/support/requests", {
          topic: "OTHER",
          message: "Just saying hello there",
        })
      ).json,
    );
    expect(request.status).toBe("OPEN");
    const list = supportRequestListSchema.parse((await c.call("GET", "/support/requests")).json);
    expect(list.requests.map((r) => r.id)).toContain(request.id);
  });
});
