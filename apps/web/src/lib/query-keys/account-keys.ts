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

/** Personal shelves: per user (or guest) and per viewed list. */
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

/** Saved payment methods and gift cards, per user. */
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
