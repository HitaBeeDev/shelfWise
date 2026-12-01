import type { SpecialOrderStatus } from "@shelfwise/shared";

/** Every internal URL, built in one place. */
export const routes = {
  home: () => "/",
  demo: () => "/demo",
  books: () => "/books",
  genre: (slug: string) => `/books/${slug}`,
  book: (slug: string) => `/book/${slug}`,
  author: (slug: string) => `/authors/${slug}`,
  series: (slug: string, order?: "reading") =>
    order ? `/series/${slug}?order=${order}` : `/series/${slug}`,
  collection: (slug: string) => `/collections/${slug}`,
  search: (q: string) => `/search?q=${encodeURIComponent(q)}`,
  cart: () => "/cart",
  checkout: () => "/checkout",
  checkoutConfirmation: () => "/checkout/confirmation",
  /** Retry or change the payment of a PENDING order (CHECKLIST 25.8). */
  checkoutPay: (number: string) => `/checkout/pay?order=${encodeURIComponent(number)}`,
  giftCards: () => "/gift-cards",
  /** Contact support, optionally about an order (CHECKLIST 25.9 / 25.14). */
  support: (orderNumber?: string) =>
    orderNumber ? `/support?order=${encodeURIComponent(orderNumber)}` : "/support",
  accountSupport: () => "/account/support",
  accountOrderReturn: (number: string) => `/account/orders/${encodeURIComponent(number)}/return`,
  tracking: (trackingNumber: string) => `/tracking/${encodeURIComponent(trackingNumber)}`,
  accountPaymentMethods: () => "/account/payment-methods",
  accountGiftCards: () => "/account/gift-cards",
  /** The invoice download behind the email's signed link (a route handler, not a page). */
  invoice: (number: string, token?: string) =>
    token
      ? `/invoice/${encodeURIComponent(number)}?token=${encodeURIComponent(token)}`
      : `/invoice/${encodeURIComponent(number)}`,
  account: () => "/account",
  accountOrders: (page?: number) =>
    page && page > 1 ? `/account/orders?page=${page}` : "/account/orders",
  accountOrder: (number: string) => `/account/orders/${encodeURIComponent(number)}`,
  accountSettings: () => "/account/settings",
  /** Your data: what's stored, why, a switch each (CHECKLIST §4.8). */
  accountData: () => "/account/data",
  accountWishlist: () => "/account/wishlist",
  accountBookshelf: () => "/account/bookshelf",
  accountAddresses: () => "/account/addresses",
  sharedWishlist: (token: string) => `/wishlists/${token}`,
  accountFollowing: () => "/account/following",
  /** A title or ISBN to start the request form with (from a search that found nothing). */
  accountSpecialOrders: (prefill: { title?: string; isbn?: string } = {}) => {
    const params = new URLSearchParams(
      Object.entries(prefill).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString();
    return params ? `/account/special-orders?${params}` : "/account/special-orders";
  },
  signIn: (next?: string) =>
    next ? `/auth/signin?next=${encodeURIComponent(next)}` : "/auth/signin",
  register: (next?: string) =>
    next ? `/auth/register?next=${encodeURIComponent(next)}` : "/auth/register",
  forgotPassword: () => "/auth/forgot-password",
  resetPassword: () => "/auth/reset-password",
  verifyEmail: (next?: string) =>
    next ? `/auth/verify-email?next=${encodeURIComponent(next)}` : "/auth/verify-email",
  prices: () => "/prices",
  admin: {
    dashboard: () => "/admin",
    orders: () => "/admin/orders",
    books: () => "/admin/books",
    newBook: () => "/admin/books/new",
    book: (id: string) => `/admin/books/${encodeURIComponent(id)}`,
    authors: () => "/admin/authors",
    inventory: ({ lowOnly = false, page = 1 }: { lowOnly?: boolean; page?: number } = {}) => {
      const params = new URLSearchParams();
      if (lowOnly) params.set("low", "1");
      if (page > 1) params.set("page", String(page));
      const search = params.toString();
      return search ? `/admin/inventory?${search}` : "/admin/inventory";
    },
    customers: () => "/admin/customers",
    collections: () => "/admin/collections",
    newCollection: () => "/admin/collections/new",
    collection: (id: string) => `/admin/collections/${encodeURIComponent(id)}`,
    specialOrders: (status?: SpecialOrderStatus) =>
      status ? `/admin/special-orders?status=${status}` : "/admin/special-orders",
    searchInsights: () => "/admin/search-insights",
    returns: () => "/admin/returns",
    support: () => "/admin/support",
  },
  shipping: () => "/prices#shipping",
  impressum: () => "/impressum",
  privacy: () => "/datenschutz",
  withdrawal: () => "/widerruf",
  withdrawalForm: () => "/widerruf#formular",
} as const;

export const FORMAT_LABEL = { PAPERBACK: "Paperback", HARDCOVER: "Hardcover" } as const;
export const LANGUAGE_LABEL = { en: "English", de: "Deutsch" } as const;

/** Open Library page for an edition, for cover attribution. Looked up by ISBN. */
export const openLibraryIsbnUrl = (isbn: string) => `https://openlibrary.org/isbn/${isbn}`;
