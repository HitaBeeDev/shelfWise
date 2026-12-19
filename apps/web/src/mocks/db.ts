import type {
  AdminCollection,
  Award,
  GiftOptions,
  Order,
  OrderItem,
  OrderReturn,
  OrderStatus,
  Review,
  Role,
  SavedAddress,
  SavedPaymentMethod,
  ShippingMethod,
  SupportRequest,
} from "@shelfwise/shared";
import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import { AUTHORS, GENRES, type MockProduct, PRODUCTS, WORKS } from "./data/catalog";
import type { ShopCatalog } from "./data/shop-catalog";
import { orderTotals } from "./money";
import { createRandom } from "./random";

// Types

export interface MockUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  /** Plain text: this is an in-memory mock, never a real credential store. */
  password: string | null;
  emailVerified: boolean;
  createdAt: string;
}

export type MockOrder = Order & { userId: string | null };

/** A gift card in the mock: the mock keeps the code (the API only a hash). */
export interface MockGiftCard {
  id: string;
  code: string;
  initialCents: number;
  balanceCents: number;
  deliverOn: string;
  expiresOn: string;
  walletUserId: string | null;
  addedAt: string | null;
}

export interface MockWishlist {
  id: string;
  userId: string;
  name: string;
  isDefault: boolean;
  shareToken: string | null;
  notify: boolean;
  createdAt: string;
  items: {
    productId: string;
    addedAt: string;
    note: string | null;
    anyFormat: boolean;
    /** A buyer's "already bought" mark, never shown to the owner. */
    claim?: { buyerName: string | null; claimToken: string; claimedAt: string };
  }[];
}

/** A bookshelf entry, stored like the API's row: shop or from elsewhere. */
export interface MockShelfEntry {
  id: string;
  userId: string;
  productId: string | null;
  workId: string | null;
  title: string | null;
  author: string | null;
  isbn: string | null;
  pages: number | null;
  status: "WANT_TO_READ" | "READING" | "READ" | null;
  owned: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  currentPage: number | null;
  rating: number | null;
  notes: string | null;
  tags: string[];
  addedAt: string;
  updatedAt: string;
}

export interface MockCartLine {
  id: string;
  productId: string;
  quantity: number;
  /** Price when added (or last confirmed by the user), to flag PRICE_CHANGED. */
  addedPriceCents: number;
  /** Set when the server lowered the quantity to the stock left; cleared on the next user change. */
  reducedToStock?: boolean;
  /** Gift options, like the real API's cart line (null / missing: not a gift). */
  gift?: GiftOptions | null;
  /** Saved for later: out of the cart, kept with it. */
  savedAt?: string | null;
}

export interface MockCart {
  id: string;
  userId: string | null;
  lines: MockCartLine[];
}

export interface MockReview extends Review {
  productId: string;
  userId: string | null;
}

export interface MockSearchLog {
  id: string;
  query: string;
  resultSlugs: string[];
  clickedSlug: string | null;
  latencyMs: number;
  at: number;
}

/** A curated collection as the API stores it: books by id, in order, with notes. */
export type MockCollection = Omit<AdminCollection, "live" | "books"> & {
  books: { productId: string; note: string | null }[];
};

export interface MockSettings {
  /** Added to every response, to see loading states. */
  latencyMs: number;
  /** Every API call fails with a 500 (except auth refresh), to see error states. */
  failAll: boolean;
  /** Every list comes back empty, to see empty states. */
  empty: boolean;
}

/** Demo accounts, also documented on the dev toolbar. Mock-only credentials. */
// One definition for the mock API and the real seed (packages/shared).
export { DEMO_ACCOUNTS } from "@shelfwise/shared";

// Seeded data

const REVIEW_TEMPLATES: { rating: number; body: string }[] = [
  { rating: 5, body: "Couldn't put it down. The last third had me reading past midnight." },
  { rating: 4, body: "Lovely writing and characters I cared about. The middle drags a little." },
  { rating: 5, body: "A perfect winter read with a pot of tea. Already ordered the next one." },
  { rating: 3, body: "Good premise, but the ending felt rushed compared to the build-up." },
  { rating: 4, body: "Clever and warm. I guessed one twist, not the other." },
  { rating: 2, body: "Beautiful sentences, but I never connected with the narrator." },
  { rating: 5, body: "Ein Buch, das lange nachwirkt. Sprachlich wunderschön." },
  { rating: 4, body: "Spannend bis zur letzten Seite, nur der Anfang ist etwas zäh." },
  { rating: 3, body: "Solide Geschichte, aber ich hatte mir mehr Tiefe bei den Figuren erhofft." },
  { rating: 5, body: "Perfect length for a weekend. Funny and surprisingly moving." },
  { rating: 4, body: "Gift for my dad, he loved it and passed it straight to my mum." },
  { rating: 1, body: "Not for me. The pacing was too slow and the plot too thin." },
];

const STATUS_FLOW: OrderStatus[] = [
  "PENDING",
  "AUTHORIZED",
  "PAID",
  "FULFILLED",
  "SHIPPED",
  "DELIVERED",
];

export function orderNumber(n: number, year = new Date().getFullYear()): string {
  return `SW-${year}-${String(n).padStart(6, "0")}`;
}

let random = createRandom(0);

function buildUsers(): MockUser[] {
  const created = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  const users: MockUser[] = [
    {
      id: "usr_admin",
      email: DEMO_ACCOUNTS.admin.email,
      name: DEMO_ACCOUNTS.admin.name,
      role: "ADMIN",
      password: DEMO_ACCOUNTS.admin.password,
      emailVerified: true,
      createdAt: created(400),
    },
    {
      id: "usr_reader",
      email: DEMO_ACCOUNTS.customer.email,
      name: DEMO_ACCOUNTS.customer.name,
      role: "CUSTOMER",
      password: DEMO_ACCOUNTS.customer.password,
      emailVerified: true,
      createdAt: created(200),
    },
  ];
  users.push({
    id: "usr_guest",
    email: DEMO_ACCOUNTS.guest.email,
    name: DEMO_ACCOUNTS.guest.name,
    role: "CUSTOMER",
    password: DEMO_ACCOUNTS.guest.password,
    emailVerified: true,
    createdAt: created(1),
  });
  for (let i = 0; i < 48; i++) {
    const firstName = random.firstName();
    const lastName = random.lastName();
    users.push({
      id: `usr_${String(i + 1).padStart(3, "0")}`,
      email: `${firstName}.${lastName}${i}@example.test`.toLowerCase(),
      name: `${firstName} ${lastName}`,
      role: "CUSTOMER",
      password: "password123",
      emailVerified: random.chance(0.9),
      createdAt: random.daysAgo(730).toISOString(),
    });
  }
  return users;
}

function itemFromProduct(product: MockProduct, quantity: number, n: number): OrderItem {
  return {
    id: `oit_${n}`,
    productId: product.id,
    productSlug: product.slug,
    title: product.title,
    authorNames: product.authorNames,
    format: product.format,
    isbn: product.isbn,
    coverId: product.coverId,
    quantity,
    unitPriceCents: product.priceCents,
    lineTotalCents: product.priceCents * quantity,
    vatRateBps: 700,
    gift: null,
  };
}

/** Builds a complete order with a status history up to `status`. */
export function buildOrder(input: {
  id: string;
  number: string;
  userId: string | null;
  email: string;
  name: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: Date;
  shippingMethod: ShippingMethod;
  address?: Order["shippingAddress"];
  billingAddress?: Order["billingAddress"];
  deliveryPoint?: Order["deliveryPoint"];
  deliveryNote?: string | null;
}): MockOrder {
  const subtotal = input.items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const terminal = ["CANCELLED", "EXPIRED", "REFUNDED"].includes(input.status);
  const reached = terminal
    ? input.status === "REFUNDED"
      ? STATUS_FLOW.slice(0, 4)
      : STATUS_FLOW.slice(0, input.status === "EXPIRED" ? 1 : 2)
    : STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(input.status) + 1);
  const steps = [...reached, ...(terminal ? [input.status] : [])];
  // 3 hours between steps, squeezed for recent orders so no step lies in the future.
  const age = Math.max(0, Date.now() - input.createdAt.getTime());
  const gap = Math.min(3 * 3_600_000, steps.length > 1 ? age / (steps.length - 1) : 0);
  const history = steps.map((status, i) => ({
    status,
    at: new Date(input.createdAt.getTime() + i * gap).toISOString(),
  }));

  return {
    id: input.id,
    number: input.number,
    status: input.status,
    cancelReason: input.status === "CANCELLED" ? "OUT_OF_STOCK" : null,
    email: input.email,
    items: input.items,
    totals: orderTotals(subtotal, input.shippingMethod),
    currency: "EUR",
    shippingAddress: input.address ?? {
      fullName: input.name,
      line1: random.street(),
      postalCode: `${random.int(1, 9)}${random.digits(4)}`,
      city: random.city(),
      country: "DE",
    },
    billingAddress: input.billingAddress ?? null,
    deliveryPoint: input.deliveryPoint ?? null,
    deliveryNote: input.deliveryNote ?? null,
    shippingMethod: input.shippingMethod,
    promoCode: null,
    payment: input.status === "PENDING" ? null : { method: "card", label: "Visa •••• 4242" },
    trackingNumber: ["SHIPPED", "DELIVERED"].includes(input.status)
      ? `DHL${random.digits(12)}`
      : null,
    shipments: [],
    cancelledLines: [],
    history,
    createdAt: input.createdAt.toISOString(),
    userId: input.userId,
  };
}

function statusForAge(daysAgo: number): OrderStatus {
  const roll = random.int(0, 99);
  if (roll < 4) return "CANCELLED";
  if (roll < 6) return "REFUNDED";
  if (roll < 8) return "EXPIRED";
  if (daysAgo < 1) return roll < 50 ? "PAID" : "AUTHORIZED";
  if (daysAgo < 3) return roll < 50 ? "FULFILLED" : "PAID";
  if (daysAgo < 7) return "SHIPPED";
  return "DELIVERED";
}

function buildOrders(users: MockUser[], books: MockProduct[]): MockOrder[] {
  const customers = users.filter((u) => u.role === "CUSTOMER");
  const orders: MockOrder[] = [];
  let itemN = 0;
  for (let i = 0; i < 140; i++) {
    // Five orders each for the demo customer and the demo guest, so "My orders" is never empty.
    const user = i < 10 ? customers[Math.floor(i / 5)] : random.pick(customers);
    if (!user) continue;
    const daysAgo = i < 10 ? (i % 5) * 9 + 1 : random.float(0, 60);
    const products = random.some(books, 1, 3);
    const items = products.map((p) => itemFromProduct(p, random.int(1, 2), ++itemN));
    orders.push(
      buildOrder({
        id: `ord_${String(i + 1).padStart(4, "0")}`,
        number: orderNumber(i + 1),
        userId: user.id,
        email: user.email,
        name: user.name,
        items,
        status: statusForAge(daysAgo),
        createdAt: new Date(Date.now() - daysAgo * 86_400_000),
        shippingMethod: random.chance(0.8) ? "STANDARD" : "EXPRESS",
      }),
    );
  }
  return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function buildReviews(products: MockProduct[]): MockReview[] {
  const reviews: MockReview[] = [];
  products.forEach((product, p) => {
    const count = p % 5; // 0–4 reviews per book
    for (let r = 0; r < count; r++) {
      const template = REVIEW_TEMPLATES[(p * 3 + r) % REVIEW_TEMPLATES.length];
      if (!template) continue;
      reviews.push({
        id: `rev_${product.id}_${r}`,
        productId: product.id,
        userId: null,
        rating: template.rating,
        body: template.body,
        authorName: `${random.firstName()} ${random.lastName().charAt(0)}.`,
        verifiedPurchase: random.chance(0.7),
        createdAt: random.daysAgo(365).toISOString(),
      });
    }
  });
  return reviews;
}

/**
 * 30 days of searches for the admin's search insights: popular queries that get clicks,
 * and a few the catalog can't answer (no ebooks, audiobooks or manga here).
 */
function buildSearchLog(products: MockProduct[]): MockSearchLog[] {
  const titles = products.slice(0, 12).map((p) => p.title.toLowerCase());
  const answered = [
    "a cozy mystery set in winter under €15",
    "a short book for a train ride",
    "something like the hobbit but for adults",
    "ein spannender krimi unter 12 euro",
    "krimi",
    "fantasy",
    "murakami",
    "liebesroman",
    ...titles,
  ];
  const unanswered = [
    "hörbuch",
    "ebook",
    "manga one piece",
    "kochbuch vegan",
    "harry potter band 8",
  ];
  const log: MockSearchLog[] = [];
  for (let i = 0; i < 420; i++) {
    const zero = random.int(1, 100) <= 9;
    // Earlier queries in the list are more popular (a long tail, like real search).
    const pool = zero ? unanswered : answered;
    const query = pool[Math.floor(Math.pow(random.next(), 2) * pool.length)] ?? pool[0]!;
    const results = zero ? [] : random.some(products, 3, 12);
    const clicked = results.length > 0 && random.chance(0.42) ? random.pick(results).slug : null;
    log.push({
      id: `srch_seed_${i}`,
      query,
      resultSlugs: results.map((p) => p.slug),
      clickedSlug: clicked,
      latencyMs: random.int(35, random.int(1, 20) === 1 ? 900 : 260),
      at: Date.now() - random.float(0, 30) * 86_400_000,
    });
  }
  return log;
}

/** Demo shelves: one of each kind, the seasonal one always running. */
function buildCollections(products: MockProduct[]): MockCollection[] {
  const pick = (from: number, count: number, notes: (string | null)[] = []) =>
    products
      .filter((p) => p.isActive)
      .slice(from, from + count)
      .map((p, i) => ({ productId: p.id, note: notes[i] ?? null }));
  const now = new Date().toISOString();
  return [
    {
      id: "col_staff",
      slug: "staff-picks",
      kind: "STAFF_PICKS",
      title: "Staff picks",
      description: "The books we keep pressing into customers' hands.",
      startsOn: null,
      endsOn: null,
      books: pick(0, 8, ["Gone in a weekend.", "You won't guess the ending."]),
      updatedAt: now,
    },
    {
      id: "col_season",
      slug: "winter-reads",
      kind: "SEASONAL",
      title: "Winter reads",
      description: "Books for the darkest months.",
      startsOn: null,
      endsOn: null,
      books: pick(10, 6),
      updatedAt: now,
    },
    {
      id: "col_club",
      slug: "book-club",
      kind: "BOOK_CLUB",
      title: "Book club picks",
      description: "Books that start an argument.",
      startsOn: null,
      endsOn: null,
      books: pick(20, 6, ["Whose side are you on?"]),
      updatedAt: now,
    },
    {
      id: "col_spring",
      slug: "spring-2030",
      kind: "SEASONAL",
      title: "Spring 2030",
      description: null,
      startsOn: "2030-03-01",
      endsOn: "2030-05-31",
      books: pick(30, 4),
      updatedAt: now,
    },
  ];
}

// The database

/** The exported real catalog (hosted demo); null is the small sample the tests know. */
let shop: ShopCatalog | null = null;

function shopProducts(catalog: ShopCatalog): MockProduct[] {
  return catalog.products.map(({ series: _series, similar: _similar, ...product }) => ({
    ...product,
    isActive: true,
    lowStockThreshold: 3,
    customCover: null,
  }));
}

function shopCollections(catalog: ShopCatalog, products: MockProduct[]): MockCollection[] {
  const idOf = new Map(products.map((p) => [p.slug, p.id]));
  return catalog.collections.map((collection) => ({
    ...collection,
    id: `col_${collection.slug}`,
    startsOn: null,
    endsOn: null,
    books: collection.books.flatMap(({ slug, note }) => {
      const productId = idOf.get(slug);
      return productId ? [{ productId, note }] : [];
    }),
    updatedAt: new Date().toISOString(),
  }));
}

const GUEST = "usr_guest";
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

/** The demo account starts with something on every page. Books in stock, one per work. */
function guestShelves(products: MockProduct[]) {
  const works = new Set<string>();
  const books = random
    .some(products, products.length, products.length)
    .filter((p) => p.stock > 3 && p.coverId && !works.has(p.workId) && works.add(p.workId));
  const wishlist: MockWishlist = {
    id: "wl_guest",
    userId: GUEST,
    name: "Wishlist",
    isDefault: true,
    shareToken: null,
    notify: false,
    createdAt: daysAgo(40),
    items: books.slice(0, 6).map((p, i) => ({
      productId: p.id,
      addedAt: daysAgo(i * 3 + 1),
      note: null,
      anyFormat: false,
    })),
  };
  const shelf = books.slice(6, 14).map((p, i): MockShelfEntry => {
    const status = i < 2 ? "READING" : i < 6 ? "READ" : "WANT_TO_READ";
    return {
      id: `shf_guest_${i}`,
      userId: GUEST,
      productId: p.id,
      workId: p.workId,
      title: null,
      author: null,
      isbn: null,
      pages: null,
      status,
      owned: i % 2 === 0,
      startedOn: status === "WANT_TO_READ" ? null : daysAgo(i * 12 + 9).slice(0, 10),
      finishedOn: status === "READ" ? daysAgo(i * 12).slice(0, 10) : null,
      currentPage: status === "READING" ? Math.round(p.pages * 0.4) : null,
      rating: status === "READ" ? random.int(3, 5) : null,
      notes: null,
      tags: [],
      addedAt: daysAgo(i * 12 + 10),
      updatedAt: daysAgo(i),
    };
  });
  const authors = books.slice(14, 18).flatMap((p) => p.authors[0]?.author.slug ?? []);
  const following = [...new Set(authors)].map((slug, i) => ({ slug, followedAt: daysAgo(i + 2) }));
  return { wishlist, shelf, following };
}

function createDb() {
  random = createRandom(20_260_105);
  const users = buildUsers();
  const products = shop ? shopProducts(shop) : structuredClone(PRODUCTS);
  const guest = shop && guestShelves(products);
  return {
    genres: structuredClone(shop?.genres ?? GENRES),
    authors: shop ? shop.authors.map(({ series: _series, ...a }) => a) : structuredClone(AUTHORS),
    works: shop ? shop.works.map(({ awards: _awards, ...work }) => work) : structuredClone(WORKS),
    products,
    users,
    orders: buildOrders(users, products),
    reviews: shop
      ? shop.reviews.map((review): MockReview => ({ ...review, userId: null }))
      : buildReviews(products),
    carts: new Map<string, MockCart>(),
    /** "Notify me when back in stock" requests (signed-in users), like the real API's. */
    backInStock: [] as { userId: string; productId: string }[],
    /** Curated collections, like the real API's. */
    collections: shop ? shopCollections(shop, products) : buildCollections(products),
    /** user id → genre ids picked in Settings → Your interests. */
    interests: new Map<string, string[]>(),
    /** user id → "Remember books I look at" and the ids, newest first. */
    recentlyViewed: new Map<string, { remembering: boolean; productIds: string[] }>(),
    /** user id → work ids marked "Not interested". */
    dismissed: new Map<string, Set<string>>(),
    /** Wishlists: each with its entries, newest first. */
    wishlists: guest ? [guest.wishlist] : ([] as MockWishlist[]),
    /** Per user: followed author slugs with when, newest first. */
    following: new Map<string, { slug: string; followedAt: string }[]>(
      guest ? [[GUEST, guest.following]] : [],
    ),
    /** Saved addresses per user, newest first. */
    savedAddresses: new Map<string, SavedAddress[]>(),
    /** Saved payment methods per user, newest first. */
    savedPaymentMethods: new Map<string, SavedPaymentMethod[]>(),
    /** Gift cards. */
    giftCards: [] as MockGiftCard[],
    /** Bookshelf entries and reading goals. */
    shelf: guest?.shelf ?? ([] as MockShelfEntry[]),
    readingGoals: new Map<string, Map<number, number>>(),
    /** user id → when they consented to personalised suggestions; the demo reader has, like the seed. */
    personalizedAt: new Map<string, string>([["usr_reader", new Date(0).toISOString()]]),
    returns: [] as (OrderReturn & { userId: string })[],
    requests: [] as (SupportRequest & { userId: string | null })[],
    /** Order id → cart id, for orders waiting for their payment to be confirmed. */
    awaitingPayment: new Map<string, string>(),
    /** The same for confirmed payments still being authorised and captured. */
    paying: new Map<string, string>(),
    /** refresh-cookie session id → user id */
    sessions: new Map<string, string>(),
    /** access token → user id + expiry (15 min, like the real API) */
    accessTokens: new Map<string, { userId: string; expiresAt: number }>(),
    searchLog: buildSearchLog(products),
    settings: { latencyMs: 0, failAll: false, empty: false } as MockSettings,
    counters: { order: 140, item: 10_000, id: 0 },
  };
}

export let db = createDb();

/** Fresh data (tests, the toolbar's "Reset data"). Settings are reset too. */
export function resetDb() {
  db = createDb();
}

/** What the real catalog knows and the sample doesn't. Never changes, so it isn't in `db`. */
export interface ShopFacts {
  awards: Map<string, Award[]>;
  series: ShopCatalog["series"];
  bookSeries: Map<string, ShopCatalog["products"][number]["series"]>;
  similar: Map<string, string[]>;
  authorSeries: Map<string, ShopCatalog["authors"][number]["series"]>;
}
export let shopFacts: ShopFacts | null = null;

/** Raise it when the stored shape changes; the books' newest change is part of it. */
const STATE_VERSION = 1;
export let SHOP_VERSION = "";

export function stockShop(catalog: ShopCatalog) {
  shop = catalog;
  shopFacts = {
    awards: new Map(catalog.works.map((w) => [w.id, w.awards])),
    series: catalog.series,
    bookSeries: new Map(catalog.products.map((p) => [p.slug, p.series])),
    similar: new Map(catalog.products.map((p) => [p.slug, p.similar])),
    authorSeries: new Map(catalog.authors.map((a) => [a.slug, a.series])),
  };
  const newest = catalog.products.reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), "");
  SHOP_VERSION = `${STATE_VERSION}:${catalog.products.length}:${newest}`;
  resetDb();
}

export function restoreDb(saved: typeof db) {
  db = saved;
}

/** "Reset demo": starting data again, still signed in. */
export function resetVisitorData() {
  const { sessions, accessTokens } = db;
  resetDb();
  Object.assign(db, { sessions, accessTokens });
}

export function nextId(prefix: string): string {
  db.counters.id++;
  return `${prefix}_${Date.now().toString(36)}${db.counters.id.toString(36)}`;
}
