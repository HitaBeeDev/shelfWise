/**
 * Every key this app writes to the visitor's browser storage, in one plain module (no
 * "use client"), so the privacy policy can list exactly these and never drift from them.
 */
export const STORAGE_KEYS = {
  /** localStorage: light / dark / system choice. */
  theme: "shelfwise:theme",
  /** localStorage, guests only: display copy of the cart (the server cart is the truth). */
  cart: "shelfwise:cart",
  /** localStorage, admins only: play a sound for new orders in the live feed. */
  adminFeedSound: "shelfwise:admin-feed-sound",
  /** localStorage, only once switched on: ids of the last books opened, newest first. */
  recentlyViewed: "shelfwise:recently-viewed",
  /** localStorage: the visitor switched on "Remember books I look at". */
  rememberViewed: "shelfwise:remember-viewed",
  /** localStorage: the last searches typed in this browser, newest first. */
  recentSearches: "shelfwise:recent-searches",
  /** localStorage, guests only: books marked "Not interested", newest first. */
  dismissed: "shelfwise:dismissed",
  /** localStorage: undo tokens for "bought" marks made on this shared wishlist. */
  giftClaims: (shareToken: string) => `shelfwise:gift-claims:${shareToken}`,
  /** localStorage: the header's EN / DE choice (book language for examples and the home shelf). */
  bookLanguage: "shelfwise:book-language",
  /** sessionStorage: the demo banner was closed for this visit. */
  demoBannerHidden: "shelfwise:demo-banner-hidden",
  /** sessionStorage: email and name from a guest checkout, to prefill "create account". */
  guestCheckout: (orderNumber: string) => `shelfwise:guest-checkout:${orderNumber}`,
  /** sessionStorage: items and totals for the confirmation page. */
  orderSnapshot: (orderNumber: string) => `shelfwise:order:${orderNumber}`,
} as const;
