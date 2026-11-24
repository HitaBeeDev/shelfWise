import type {
  AdminBookListQueryInput,
  AdminOrderListQueryInput,
  BookListQueryInput,
  EndpointQuery,
  SearchQueryInput,
} from "@shelfwise/shared";

/**
 * Query-key factory: the only place query keys are built, so invalidation by prefix
 * stays correct (`bookKeys.all` invalidates every list and detail). Filter objects are
 * the contract's query types, exactly what goes into the URL.
 */

export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  list: (filters: BookListQueryInput) => [...bookKeys.lists(), filters] as const,
  details: () => [...bookKeys.all, "detail"] as const,
  detail: (slug: string) => [...bookKeys.details(), slug] as const,
  similar: (slug: string) => [...bookKeys.detail(slug), "similar"] as const,
  reviews: (slug: string) => [...bookKeys.detail(slug), "reviews"] as const,
  /** Per user: another account in the same tab has its own answer. */
  notifyMe: (slug: string, userId: string) =>
    [...bookKeys.detail(slug), "notify-me", userId] as const,
};

export const authorKeys = {
  all: ["authors"] as const,
  detail: (slug: string) => [...authorKeys.all, slug] as const,
};

export const genreKeys = {
  all: ["genres"] as const,
};

export const searchKeys = {
  all: ["search"] as const,
  results: (query: SearchQueryInput) => [...searchKeys.all, "results", query] as const,
  suggestions: (q: string) => [...searchKeys.all, "suggestions", q] as const,
  popular: () => [...searchKeys.all, "popular"] as const,
};

export const authKeys = {
  me: ["auth", "me"] as const,
};

export const cartKeys = {
  all: ["cart"] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
  detail: (number: string) => [...orderKeys.all, "detail", number] as const,
};

/** Personal shelves (CHECKLIST 25.2): per user (or guest) and per viewed list. */
export const personalKeys = {
  all: ["personal"] as const,
  shelves: (userId: string | null, viewed: readonly string[]) =>
    [...personalKeys.all, "shelves", userId, viewed.join(",")] as const,
  /** The account's "Remember books I look at" and its books. */
  recentlyViewed: (userId: string) => [...personalKeys.all, "recently-viewed", userId] as const,
  /** How many books the account marked "Not interested". */
  dismissals: (userId: string) => [...personalKeys.all, "dismissals", userId] as const,
  /** Consent to personalised suggestions. */
  personalization: (userId: string) => [...personalKeys.all, "personalization", userId] as const,
  /** Settings → Your interests. */
  interests: (userId: string) => [...personalKeys.all, "interests", userId] as const,
};

export const wishlistKeys = {
  /** Per user: another account in the same tab has its own list. */
  mine: (userId: string) => ["wishlist", userId] as const,
};

export const addressKeys = {
  /** Per user: another account in the same tab has its own. */
  mine: (userId: string) => ["addresses", userId] as const,
};

/** Saved payment methods and gift cards (CHECKLIST 25.8), per user. */
export const paymentKeys = {
  all: ["payments"] as const,
  methods: (userId: string) => [...paymentKeys.all, "methods", userId] as const,
  wallet: (userId: string) => [...paymentKeys.all, "gift-card-wallet", userId] as const,
  /** The checkout summary for these codes (the cart's subtotal is part of the key). */
  quote: (input: object) => [...paymentKeys.all, "quote", input] as const,
};

export const bookshelfKeys = {
  /** Per user; the book-page entries sit under it, so one invalidation covers both. */
  mine: (userId: string) => ["bookshelf", userId] as const,
  book: (userId: string, productId: string) => ["bookshelf", userId, "book", productId] as const,
};

export const giftClaimKeys = {
  /** Per shared list and viewer: the owner gets `hidden`, everyone else the marks. */
  list: (shareToken: string, viewerId: string) => ["gift-claims", shareToken, viewerId] as const,
};

export const followKeys = {
  /** Per user: another account in the same tab follows other authors. */
  mine: (userId: string) => ["following", userId] as const,
  /** Whether this user follows this author. */
  status: (userId: string, slug: string) => ["following", userId, slug] as const,
};

export const seriesKeys = {
  /** Which volumes this user owns of this series. */
  owned: (userId: string, slug: string) => ["series-owned", userId, slug] as const,
};

export const specialOrderKeys = {
  /** Per user: another account in the same tab has its own list. */
  mine: (userId: string) => ["special-orders", userId] as const,
};

export const adminKeys = {
  all: ["admin"] as const,
  kpis: () => [...adminKeys.all, "kpis"] as const,
  orders: (filters: AdminOrderListQueryInput = {}) =>
    [...adminKeys.all, "orders", filters] as const,
  order: (id: string) => [...adminKeys.all, "order", id] as const,
  books: (filters: AdminBookListQueryInput = {}) => [...adminKeys.all, "books", filters] as const,
  book: (id: string) => [...adminKeys.all, "book", id] as const,
  inventory: (filters: EndpointQuery<"admin.inventory.list"> = {}) =>
    [...adminKeys.all, "inventory", filters] as const,
  customers: (filters: EndpointQuery<"admin.customers.list"> = {}) =>
    [...adminKeys.all, "customers", filters] as const,
  searchInsights: (days: number) => [...adminKeys.all, "search-insights", days] as const,
  collections: () => [...adminKeys.all, "collections"] as const,
  collection: (id: string) => [...adminKeys.collections(), id] as const,
  specialOrders: (filters: EndpointQuery<"admin.specialOrders.list"> = {}) =>
    [...adminKeys.all, "special-orders", filters] as const,
};
