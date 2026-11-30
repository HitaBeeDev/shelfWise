import type { z } from "zod";

import {
  placesQuerySchema,
  placesSchema,
  savedAddressesSchema,
  savedAddressInputSchema,
  savedAddressSchema,
  savedAddressUpdateSchema,
} from "./schemas/address";
import {
  adminBookListQuerySchema,
  adminBookListResponseSchema,
  adminBookSchema,
  adminKpisSchema,
  adminOrderListQuerySchema,
  adminOrderListResponseSchema,
  authorInputSchema,
  authorSearchQuerySchema,
  authorSearchResponseSchema,
  authorUpdateInputSchema,
  bookInputSchema,
  bookUpdateInputSchema,
  customerListQuerySchema,
  customerListResponseSchema,
  inventoryQuerySchema,
  inventoryResponseSchema,
  inventoryRowSchema,
  isbnLookupResponseSchema,
  searchInsightsQuerySchema,
  searchInsightsSchema,
  updateOrderStatusInputSchema,
  updateStockInputSchema,
  uploadSignatureSchema,
  workInputSchema,
} from "./schemas/admin";
import {
  adminReturnUpdateSchema,
  adminSupportAnswerSchema,
  buyAgainResultSchema,
  orderCancelInputSchema,
  orderDeliveryUpdateSchema,
  returnInputSchema,
  returnListSchema,
  returnSchema,
  supportInputSchema,
  supportRequestListSchema,
  supportRequestSchema,
  trackingSchema,
} from "./schemas/after-sales";
import {
  authResponseSchema,
  changePasswordInputSchema,
  deleteAccountInputSchema,
  emailOnlyInputSchema,
  loginInputSchema,
  meSchema,
  registerInputSchema,
  resetPasswordInputSchema,
  updateProfileInputSchema,
  verifyEmailInputSchema,
} from "./schemas/auth";
import { authorSchema } from "./schemas/author";
import { authorDetailSchema } from "./schemas/author-detail";
import {
  bookshelfSchema,
  readingGoalInputSchema,
  shelfAddInputSchema,
  shelfBookSchema,
  shelfEntrySchema,
  shelfImportInputSchema,
  shelfImportResultSchema,
  shelfUpdateInputSchema,
} from "./schemas/bookshelf";
import { addCartItemInputSchema, cartSchema, updateCartItemInputSchema } from "./schemas/cart";
import {
  checkoutInputSchema,
  checkoutQuoteInputSchema,
  checkoutQuoteSchema,
  checkoutResponseSchema,
  orderPaymentResponseSchema,
} from "./schemas/checkout";
import {
  adminCollectionListSchema,
  adminCollectionSchema,
  collectionInputSchema,
  collectionListSchema,
  collectionSchema,
} from "./schemas/collection";
import { followedAuthorsSchema, followStatusSchema } from "./schemas/follow";
import { genreTreeSchema } from "./schemas/genre";
import {
  giftCardBalanceInputSchema,
  giftCardBalanceSchema,
  giftCardPurchaseInputSchema,
  giftCardPurchaseResponseSchema,
  giftCardWalletSchema,
} from "./schemas/gift-card";
import { healthSchema } from "./schemas/health";
import {
  invoiceQuerySchema,
  orderListQuerySchema,
  orderListResponseSchema,
  orderSchema,
  orderStatusResponseSchema,
} from "./schemas/order";
import {
  demoConfirmInputSchema,
  demoConfirmResponseSchema,
  savedPaymentMethodsSchema,
} from "./schemas/payment";
import {
  dismissalsSchema,
  dismissInputSchema,
  interestsSchema,
  personalizationSchema,
  personalShelvesQuerySchema,
  personalShelvesSchema,
  recentlyViewedStateSchema,
  updatePersonalizationInputSchema,
  updateRecentlyViewedInputSchema,
} from "./schemas/personal";
import {
  bookDetailSchema,
  bookListQuerySchema,
  bookListResponseSchema,
  catalogFacetsQuerySchema,
  catalogFacetsResponseSchema,
  notifyMeStatusSchema,
  similarBooksResponseSchema,
} from "./schemas/product";
import {
  createReviewInputSchema,
  reviewListQuerySchema,
  reviewListResponseSchema,
  reviewSchema,
} from "./schemas/review";
import {
  searchClickInputSchema,
  searchPopularResponseSchema,
  searchQuerySchema,
  searchResponseSchema,
  searchSuggestQuerySchema,
  searchSuggestResponseSchema,
} from "./schemas/search";
import { seriesDetailSchema, seriesOwnedSchema } from "./schemas/series";
import { sitemapSchema } from "./schemas/sitemap";
import {
  adminSpecialOrderListQuerySchema,
  adminSpecialOrderListResponseSchema,
  adminSpecialOrderSchema,
  specialOrderInputSchema,
  specialOrderListSchema,
  specialOrderSchema,
  updateSpecialOrderInputSchema,
} from "./schemas/special-order";
import {
  giftClaimInputSchema,
  giftClaimsSchema,
  giftClaimTokenSchema,
  sharedWishlistSchema,
  wishlistAddInputSchema,
  wishlistCreateInputSchema,
  wishlistItemAddInputSchema,
  wishlistItemUpdateInputSchema,
  wishlistListSchema,
  wishlistsSchema,
  wishlistUpdateInputSchema,
} from "./schemas/wishlist";
import { workSchema } from "./schemas/work";

/**
 * Who may call an endpoint.
 * - `public`: anyone
 * - `optional`: anyone; uses the signed-in user if there is one, otherwise the guest cookie
 * - `user`: a signed-in user (403 for another user's resource)
 * - `admin`: role ADMIN (403 for customers)
 * - `refresh-cookie`: the httpOnly refresh cookie, no access token
 * - `stripe-signature`: Stripe's webhook signature, nothing else
 */
/** Global prefix of every API route (NestJS `setGlobalPrefix`, Phase 9). */
export const API_PREFIX = "/api/v1";

export type EndpointAuth =
  "public" | "optional" | "user" | "admin" | "refresh-cookie" | "stripe-signature";

export interface EndpointDef {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  /** Relative to `/api/v1`. `:param` segments are path parameters. */
  path: `/${string}`;
  auth: EndpointAuth;
  summary: string;
  query?: z.ZodType;
  body?: z.ZodType;
  /**
   * `null` = 204 No Content. `"redirect"` = 302 to another site (OAuth). `"pdf"` = 200 with
   * an `application/pdf` body (the invoice).
   */
  response: z.ZodType | null | "redirect" | "pdf";
  /** Success status when it isn't 200 / 204. */
  status?: 201 | 302;
}

/**
 * ★ The API contract: every endpoint the web app may call. MSW mocks it (Phase 3.2), the
 * NestJS API implements exactly this list (Phases 9–17), and `docs/API_CONTRACT.md` is
 * generated from it (`pnpm --filter @shelfwise/shared contract:doc`), so the three can't
 * drift apart. Every non-2xx response has the `apiErrorSchema` body.
 */
export const contract = {
  /* ── Catalog ───────────────────────────────────────────────────────────── */
  "books.list": {
    method: "GET",
    path: "/books",
    auth: "public",
    summary: "Catalog with filters, sort and pagination",
    query: bookListQuerySchema,
    response: bookListResponseSchema,
  },
  "books.facets": {
    method: "GET",
    path: "/books/facets",
    auth: "public",
    summary:
      "Publishers and authors with books in stock (optionally in one genre), for the catalog filters",
    query: catalogFacetsQuerySchema,
    response: catalogFacetsResponseSchema,
  },
  "books.get": {
    method: "GET",
    path: "/books/:slug",
    auth: "public",
    summary: "One edition with its work, authors and other formats",
    response: bookDetailSchema,
  },
  "books.similar": {
    method: "GET",
    path: "/books/:slug/similar",
    auth: "public",
    summary:
      '"Books like this": nearest by embedding, filled up by genre and tags; other editions of the work excluded',
    response: similarBooksResponseSchema,
  },
  "books.reviews": {
    method: "GET",
    path: "/books/:slug/reviews",
    auth: "public",
    summary: "Reviews with rating summary",
    query: reviewListQuerySchema,
    response: reviewListResponseSchema,
  },
  "books.createReview": {
    method: "POST",
    path: "/books/:slug/reviews",
    auth: "user",
    summary: "Write or replace the user's review; verified-purchase computed by the server",
    body: createReviewInputSchema,
    response: reviewSchema,
    status: 201,
  },
  "books.notifyMeStatus": {
    method: "GET",
    path: "/books/:slug/notify-me",
    auth: "user",
    summary: "Whether I asked to be emailed when this book is back in stock",
    response: notifyMeStatusSchema,
  },
  "books.notifyMe": {
    method: "POST",
    path: "/books/:slug/notify-me",
    auth: "user",
    summary:
      "Email me once when this sold-out book is back in stock (409 while in stock); idempotent",
    response: null,
  },
  "books.cancelNotifyMe": {
    method: "DELETE",
    path: "/books/:slug/notify-me",
    auth: "user",
    summary: "Don't email me about this book after all; idempotent",
    response: null,
  },
  "authors.get": {
    method: "GET",
    path: "/authors/:slug",
    auth: "public",
    summary: "Author with all their active books",
    response: authorDetailSchema,
  },
  "authors.followStatus": {
    method: "GET",
    path: "/authors/:slug/follow",
    auth: "user",
    summary: "Whether I follow this author",
    response: followStatusSchema,
  },
  "authors.follow": {
    method: "POST",
    path: "/authors/:slug/follow",
    auth: "user",
    summary: "Follow an author: one email per new book of theirs in the shop; idempotent",
    response: null,
  },
  "authors.unfollow": {
    method: "DELETE",
    path: "/authors/:slug/follow",
    auth: "user",
    summary: "Stop following an author; idempotent",
    response: null,
  },
  "wishlists.shared": {
    method: "GET",
    path: "/wishlists/shared/:token",
    auth: "public",
    summary: "A wishlist its owner shared by link (404 once sharing is off)",
    response: sharedWishlistSchema,
  },
  "wishlists.claims": {
    method: "GET",
    path: "/wishlists/shared/:token/claims",
    auth: "optional",
    summary: "Which books on a shared list buyers marked as bought (hidden from the owner)",
    response: giftClaimsSchema,
  },
  "wishlists.claim": {
    method: "POST",
    path: "/wishlists/shared/:token/claims",
    auth: "optional",
    summary: "Mark a book on a shared list as bought (409 if someone did; 403 for the owner)",
    body: giftClaimInputSchema,
    response: giftClaimTokenSchema,
    status: 201,
  },
  "wishlists.releaseClaim": {
    method: "POST",
    path: "/wishlists/shared/:token/claims/:productId/release",
    auth: "optional",
    summary: "Take back my 'bought' mark, with the token I got for it",
    body: giftClaimTokenSchema,
    response: null,
  },
  "series.get": {
    method: "GET",
    path: "/series/:slug",
    auth: "public",
    summary:
      "A series: its volumes in the shop with numbers, missing numbers, box sets, companions",
    response: seriesDetailSchema,
  },
  "series.owned": {
    method: "GET",
    path: "/series/:slug/owned",
    auth: "user",
    summary: "Which volumes of this series I bought (a box set counts as its volumes)",
    response: seriesOwnedSchema,
  },
  "collections.list": {
    method: "GET",
    path: "/collections",
    auth: "public",
    summary: "Curated shelves showing today (staff picks, book club, seasonal), homepage order",
    response: collectionListSchema,
  },
  "collections.get": {
    method: "GET",
    path: "/collections/:slug",
    auth: "public",
    summary:
      "One curated collection with every active book and staff's notes (404 when not showing)",
    response: collectionSchema,
  },
  "personal.shelves": {
    method: "GET",
    path: "/personal/shelves",
    auth: "optional",
    summary:
      "Homepage shelves for this reader: next in a series they bought from, more by their authors, like what they viewed, picked for them, and recently viewed. Signed in: only with consent to personalised suggestions (else recently viewed only), from the account's data; guests: ?viewed= and ?hidden= from the browser",
    query: personalShelvesQuerySchema,
    response: personalShelvesSchema,
  },
  "genres.tree": {
    method: "GET",
    path: "/genres",
    auth: "public",
    summary: "Genre tree with book counts",
    response: genreTreeSchema,
  },
  "sitemap.entries": {
    method: "GET",
    path: "/sitemap",
    auth: "public",
    summary:
      "Slugs and last-change times of every active book, and of the authors and series with one, for the web app's sitemap.xml",
    response: sitemapSchema,
  },

  /* ── Smart search ──────────────────────────────────────────────────────── */
  "search.query": {
    method: "GET",
    path: "/search",
    auth: "public",
    summary: "★ Hybrid search; returns results plus the interpreted chips",
    query: searchQuerySchema,
    response: searchResponseSchema,
  },
  "search.suggest": {
    method: "GET",
    path: "/search/suggest",
    auth: "public",
    summary: "Instant suggestions (books + authors) for the search dropdown",
    query: searchSuggestQuerySchema,
    response: searchSuggestResponseSchema,
  },
  "search.popular": {
    method: "GET",
    path: "/search/popular",
    auth: "public",
    summary: "Popular searches from SearchLog, for the empty search box",
    response: searchPopularResponseSchema,
  },
  "search.click": {
    method: "POST",
    path: "/search/clicks",
    auth: "public",
    summary: "Record a result click for SearchLog",
    body: searchClickInputSchema,
    response: null,
  },

  /* ── Auth ──────────────────────────────────────────────────────────────── */
  "auth.register": {
    method: "POST",
    path: "/auth/register",
    auth: "public",
    summary: "Create an account, send the verification email, sign in",
    body: registerInputSchema,
    response: authResponseSchema,
    status: 201,
  },
  "auth.login": {
    method: "POST",
    path: "/auth/login",
    auth: "public",
    summary: "Email + password; sets the refresh cookie",
    body: loginInputSchema,
    response: authResponseSchema,
  },
  "auth.refresh": {
    method: "POST",
    path: "/auth/refresh",
    auth: "refresh-cookie",
    summary: "Rotate the refresh cookie, return a new access token (30s grace window)",
    response: authResponseSchema,
  },
  "auth.logout": {
    method: "POST",
    path: "/auth/logout",
    auth: "refresh-cookie",
    summary: "Revoke this session and clear the cookie",
    response: null,
  },
  "auth.logoutAll": {
    method: "POST",
    path: "/auth/logout-all",
    auth: "user",
    summary: "Revoke every session of the user",
    response: null,
  },
  "auth.me": {
    method: "GET",
    path: "/auth/me",
    auth: "user",
    summary: "The signed-in user's profile",
    response: meSchema,
  },
  "auth.verifyEmail": {
    method: "POST",
    path: "/auth/verify-email",
    auth: "public",
    summary:
      "Confirm an email with the token from the link; earlier guest orders with that email join the account",
    body: verifyEmailInputSchema,
    response: null,
  },
  "auth.resendVerification": {
    method: "POST",
    path: "/auth/resend-verification",
    auth: "user",
    summary: "Send the verification email again",
    response: null,
  },
  "auth.forgotPassword": {
    method: "POST",
    path: "/auth/forgot-password",
    auth: "public",
    summary: "Email a reset link; always 204 (no account enumeration)",
    body: emailOnlyInputSchema,
    response: null,
  },
  "auth.resetPassword": {
    method: "POST",
    path: "/auth/reset-password",
    auth: "public",
    summary: "Set a new password with the token from the link; revokes all sessions",
    body: resetPasswordInputSchema,
    response: null,
  },
  "auth.google": {
    method: "GET",
    path: "/auth/google",
    auth: "public",
    summary: "Start Google OAuth (redirects to Google with a state parameter)",
    response: "redirect",
    status: 302,
  },
  "auth.googleCallback": {
    method: "GET",
    path: "/auth/google/callback",
    auth: "public",
    summary: "Google returns here; sets the refresh cookie, redirects to the web app",
    response: "redirect",
    status: 302,
  },

  /* ── Account ───────────────────────────────────────────────────────────── */
  "account.updateProfile": {
    method: "PATCH",
    path: "/account/profile",
    auth: "user",
    summary: "Change name",
    body: updateProfileInputSchema,
    response: meSchema,
  },
  "account.personalization": {
    method: "GET",
    path: "/account/personalization",
    auth: "user",
    summary: "Whether the reader consented to personalised suggestions, and since when",
    response: personalizationSchema,
  },
  "account.updatePersonalization": {
    method: "PATCH",
    path: "/account/personalization",
    auth: "user",
    summary:
      "Give or withdraw consent to personalised suggestions (off = generic homepage sections)",
    body: updatePersonalizationInputSchema,
    response: personalizationSchema,
  },
  "account.interests": {
    method: "GET",
    path: "/account/interests",
    auth: "user",
    summary: "Genres the reader picked as interests",
    response: interestsSchema,
  },
  "account.updateInterests": {
    method: "PATCH",
    path: "/account/interests",
    auth: "user",
    summary: "Replace the reader's interests (the whole list)",
    body: interestsSchema,
    response: interestsSchema,
  },
  "account.recentlyViewed": {
    method: "GET",
    path: "/account/recently-viewed",
    auth: "user",
    summary: '"Remember books I look at" for this account, and the books remembered (newest first)',
    response: recentlyViewedStateSchema,
  },
  "account.updateRecentlyViewed": {
    method: "PATCH",
    path: "/account/recently-viewed",
    auth: "user",
    summary:
      "Switch remembering on or off (off deletes the list) and/or put books at the front (a book just opened, or the browser's list)",
    body: updateRecentlyViewedInputSchema,
    response: recentlyViewedStateSchema,
  },
  "account.clearRecentlyViewed": {
    method: "DELETE",
    path: "/account/recently-viewed",
    auth: "user",
    summary: "Forget the remembered books; the switch stays as it is",
    response: null,
  },
  "account.dismissals": {
    method: "GET",
    path: "/account/dismissed",
    auth: "user",
    summary: 'How many books the reader marked "Not interested"',
    response: dismissalsSchema,
  },
  "account.dismiss": {
    method: "POST",
    path: "/account/dismissed",
    auth: "user",
    summary:
      '"Not interested": leave this book (every edition) off the personal shelves; idempotent',
    body: dismissInputSchema,
    response: null,
  },
  "account.undismiss": {
    method: "DELETE",
    path: "/account/dismissed/:productId",
    auth: "user",
    summary: 'Undo "Not interested" for this book; idempotent',
    response: null,
  },
  "account.clearDismissals": {
    method: "DELETE",
    path: "/account/dismissed",
    auth: "user",
    summary: 'Show every "Not interested" book again',
    response: null,
  },
  "account.wishlists": {
    method: "GET",
    path: "/account/wishlists",
    auth: "user",
    summary: "The reader's wishlists, main one first, each with today's price and stock",
    response: wishlistsSchema,
  },
  "account.wishlistAdd": {
    method: "POST",
    path: "/account/wishlist",
    auth: "user",
    summary: "The heart: put an edition on the main wishlist; idempotent",
    body: wishlistAddInputSchema,
    response: null,
  },
  "account.wishlistRemove": {
    method: "DELETE",
    path: "/account/wishlist/:productId",
    auth: "user",
    summary: "The heart: take an edition off every wishlist; idempotent",
    response: null,
  },
  "account.wishlistCreate": {
    method: "POST",
    path: "/account/wishlists",
    auth: "user",
    summary: "Start a named wishlist (20 max, names unique per account)",
    body: wishlistCreateInputSchema,
    response: wishlistListSchema,
    status: 201,
  },
  "account.wishlistUpdate": {
    method: "PATCH",
    path: "/account/wishlists/:listId",
    auth: "user",
    summary:
      "Rename a wishlist, share it by link (a new link each time) or stop, turn restock / price emails on or off",
    body: wishlistUpdateInputSchema,
    response: wishlistListSchema,
  },
  "account.wishlistDelete": {
    method: "DELETE",
    path: "/account/wishlists/:listId",
    auth: "user",
    summary: "Delete a wishlist and its entries (not the main one); idempotent",
    response: null,
  },
  "account.wishlistItemAdd": {
    method: "POST",
    path: "/account/wishlists/:listId/items",
    auth: "user",
    summary: "Put an edition on this wishlist, with an optional note; idempotent",
    body: wishlistItemAddInputSchema,
    response: null,
  },
  "account.wishlistItemUpdate": {
    method: "PATCH",
    path: "/account/wishlists/:listId/items/:productId",
    auth: "user",
    summary: "Change an entry's note, or move it to another of my wishlists",
    body: wishlistItemUpdateInputSchema,
    response: null,
  },
  "account.wishlistItemRemove": {
    method: "DELETE",
    path: "/account/wishlists/:listId/items/:productId",
    auth: "user",
    summary: "Take an edition off this wishlist; idempotent",
    response: null,
  },
  "account.bookshelf": {
    method: "GET",
    path: "/account/bookshelf",
    auth: "user",
    summary: "My bookshelf: every entry, the tags in use and my reading goals",
    response: bookshelfSchema,
  },
  "account.bookshelfBook": {
    method: "GET",
    path: "/account/bookshelf/book/:productId",
    auth: "user",
    summary: "This title on my shelf (any edition) and my paid orders with it",
    response: shelfBookSchema,
  },
  "account.bookshelfAdd": {
    method: "POST",
    path: "/account/bookshelf",
    auth: "user",
    summary: "Put a book on my shelf: from the shop or from elsewhere (409 if the title is there)",
    body: shelfAddInputSchema,
    response: shelfEntrySchema,
    status: 201,
  },
  "account.bookshelfUpdate": {
    method: "PATCH",
    path: "/account/bookshelf/:id",
    auth: "user",
    summary: "Change status, dates, progress, rating, notes, tags, owned or the edition",
    body: shelfUpdateInputSchema,
    response: shelfEntrySchema,
  },
  "account.bookshelfRemove": {
    method: "DELETE",
    path: "/account/bookshelf/:id",
    auth: "user",
    summary: "Take a book off my shelf; idempotent",
    response: null,
  },
  "account.bookshelfImport": {
    method: "POST",
    path: "/account/bookshelf/import",
    auth: "user",
    summary: "Import rows read from a CSV (ours or Goodreads); existing books keep my data",
    body: shelfImportInputSchema,
    response: shelfImportResultSchema,
  },
  "account.readingGoal": {
    method: "POST",
    path: "/account/bookshelf/goals",
    auth: "user",
    summary: "Set a year's reading goal (target null removes it)",
    body: readingGoalInputSchema,
    response: null,
  },
  "account.addresses": {
    method: "GET",
    path: "/account/addresses",
    auth: "user",
    summary: "My saved addresses, the default first",
    response: savedAddressesSchema,
  },
  "account.addressAdd": {
    method: "POST",
    path: "/account/addresses",
    auth: "user",
    summary: "Save an address (one I already have comes back instead; 409 at 10)",
    body: savedAddressInputSchema,
    response: savedAddressSchema,
    status: 201,
  },
  "account.addressUpdate": {
    method: "PATCH",
    path: "/account/addresses/:id",
    auth: "user",
    summary: "Change a saved address, its label, or make it the default",
    body: savedAddressUpdateSchema,
    response: savedAddressSchema,
  },
  "account.addressDelete": {
    method: "DELETE",
    path: "/account/addresses/:id",
    auth: "user",
    summary: "Delete a saved address (the next one becomes the default); idempotent",
    response: null,
  },
  "account.following": {
    method: "GET",
    path: "/account/following",
    auth: "user",
    summary: "The authors I follow, newest first, with how many books each has in the shop",
    response: followedAuthorsSchema,
  },
  "account.changePassword": {
    method: "POST",
    path: "/account/password",
    auth: "user",
    summary: "Change (or set a first) password",
    body: changePasswordInputSchema,
    response: null,
  },
  "account.delete": {
    method: "DELETE",
    path: "/account",
    auth: "user",
    summary: "Delete the account; orders are anonymized, not deleted",
    body: deleteAccountInputSchema,
    response: null,
  },

  /* ── Cart ──────────────────────────────────────────────────────────────── */
  "cart.get": {
    method: "GET",
    path: "/cart",
    auth: "optional",
    summary: "The current cart; prices recomputed on every read",
    response: cartSchema,
  },
  "cart.addItem": {
    method: "POST",
    path: "/cart/items",
    auth: "optional",
    summary: "Add a book (quantity capped by stock); never takes a price",
    body: addCartItemInputSchema,
    response: cartSchema,
  },
  "cart.updateItem": {
    method: "PATCH",
    path: "/cart/items/:itemId",
    auth: "optional",
    summary: "Change a line's quantity and/or gift options",
    body: updateCartItemInputSchema,
    response: cartSchema,
  },
  "cart.removeItem": {
    method: "DELETE",
    path: "/cart/items/:itemId",
    auth: "optional",
    summary: "Remove a line",
    response: cartSchema,
  },
  "cart.moveToWishlist": {
    method: "POST",
    path: "/cart/items/:itemId/move-to-wishlist",
    auth: "user",
    summary: "Put a line's book on my main wishlist and take the line out of the cart",
    response: cartSchema,
  },

  /* ── Checkout & orders ─────────────────────────────────────────────────── */
  "checkout.create": {
    method: "POST",
    path: "/checkout",
    auth: "optional",
    summary: "★ Create a PENDING order + manual-capture PaymentIntent from the cart",
    body: checkoutInputSchema,
    response: checkoutResponseSchema,
    status: 201,
  },
  "checkout.quote": {
    method: "POST",
    path: "/checkout/quote",
    auth: "optional",
    summary:
      "The checkout summary with a promo code (shipping only), gift cards and store credit applied",
    body: checkoutQuoteInputSchema,
    response: checkoutQuoteSchema,
  },
  "checkout.places": {
    method: "GET",
    path: "/checkout/places",
    auth: "public",
    summary:
      "The towns of a postal code, for checkout's suggestions (looked up at OpenPLZ, cached)",
    query: placesQuerySchema,
    response: placesSchema,
  },
  "orders.list": {
    method: "GET",
    path: "/orders",
    auth: "user",
    summary: "The user's own orders, newest first",
    query: orderListQuerySchema,
    response: orderListResponseSchema,
  },
  "orders.get": {
    method: "GET",
    path: "/orders/:number",
    auth: "user",
    summary: "One of the user's own orders (404 for anyone else's)",
    response: orderSchema,
  },
  "orders.status": {
    method: "GET",
    path: "/orders/:number/status",
    auth: "optional",
    summary: "Order status for the confirmation page to poll; no personal data",
    response: orderStatusResponseSchema,
  },
  "orders.pay": {
    method: "POST",
    path: "/orders/:number/payment",
    auth: "optional",
    summary:
      "★ Retry or change the payment of my PENDING order: its PaymentIntent's client secret again (409 once paid)",
    response: orderPaymentResponseSchema,
  },
  "orders.cancel": {
    method: "POST",
    path: "/orders/:number/cancel",
    auth: "user",
    summary:
      "★ Cancel my order, or one line of it, before payment is captured (PENDING / AUTHORIZED)",
    body: orderCancelInputSchema,
    response: orderSchema,
  },
  "orders.updateDelivery": {
    method: "PATCH",
    path: "/orders/:number/delivery",
    auth: "user",
    summary: "Change my order's address (until dispatch) or shipping method (until payment)",
    body: orderDeliveryUpdateSchema,
    response: orderSchema,
  },
  "orders.buyAgain": {
    method: "POST",
    path: "/orders/:number/buy-again",
    auth: "user",
    summary: "Put an order's books back in my cart (sold-out ones are listed, not added)",
    response: buyAgainResultSchema,
  },
  "orders.returns": {
    method: "GET",
    path: "/orders/:number/returns",
    auth: "user",
    summary: "The returns of one of my orders, newest first",
    response: returnListSchema,
  },
  "orders.returnCreate": {
    method: "POST",
    path: "/orders/:number/returns",
    auth: "user",
    summary: "★ Return books: reason, photos, refund or replacement (eligibility checked)",
    body: returnInputSchema,
    response: returnSchema,
    status: 201,
  },
  "orders.returnLabel": {
    method: "GET",
    path: "/orders/:number/returns/:id/label",
    auth: "user",
    summary: "The return label (demo carrier) as a PDF",
    response: "pdf",
  },
  "orders.invoice": {
    method: "GET",
    path: "/orders/:number/invoice",
    auth: "optional",
    summary: "The invoice (Rechnung) as a PDF: the owner, or the signed link from the email",
    query: invoiceQuerySchema,
    response: "pdf",
  },

  /* ── Tracking & support ────────────────────────────────────────────────── */
  "tracking.get": {
    method: "GET",
    path: "/tracking/:trackingNumber",
    auth: "public",
    summary: "A parcel's tracking (simulated carrier); no names or addresses",
    response: trackingSchema,
  },
  "support.create": {
    method: "POST",
    path: "/support/requests",
    auth: "optional",
    summary: "Contact support or report a problem, optionally about an order, with images",
    body: supportInputSchema,
    response: supportRequestSchema,
    status: 201,
  },
  "support.list": {
    method: "GET",
    path: "/support/requests",
    auth: "user",
    summary: "My support requests and their answers, newest first",
    response: supportRequestListSchema,
  },

  /* ── Special orders ────────────────────────────────────────────────────── */
  "specialOrders.list": {
    method: "GET",
    path: "/special-orders",
    auth: "user",
    summary: "My requests for books that aren't in the catalog, newest first",
    response: specialOrderListSchema,
  },
  "specialOrders.create": {
    method: "POST",
    path: "/special-orders",
    auth: "user",
    summary: "Ask the shop to order a book that isn't in the catalog (409 at 10 open requests)",
    body: specialOrderInputSchema,
    response: specialOrderSchema,
    status: 201,
  },
  "specialOrders.remove": {
    method: "DELETE",
    path: "/special-orders/:id",
    auth: "user",
    summary: "Withdraw or clear one of my requests; it is deleted",
    response: null,
  },
  "payments.webhook": {
    method: "POST",
    path: "/payments/webhook",
    auth: "stripe-signature",
    summary: "★ Stripe webhook (raw body, signature checked, idempotent per event id)",
    response: null,
  },
  "payments.demoConfirm": {
    method: "POST",
    path: "/payments/demo/confirm",
    auth: "optional",
    summary:
      "★ Demo provider: confirm a PaymentIntent with a simulated method (card, PayPal, wallets, SEPA, Klarna)",
    body: demoConfirmInputSchema,
    response: demoConfirmResponseSchema,
  },
  "payments.methods": {
    method: "GET",
    path: "/payments/methods",
    auth: "user",
    summary: "My saved payment methods (brand, last 4, expiry; never a full number)",
    response: savedPaymentMethodsSchema,
  },
  "payments.removeMethod": {
    method: "DELETE",
    path: "/payments/methods/:id",
    auth: "user",
    summary: "Remove a saved payment method; idempotent",
    response: null,
  },

  /* ── Gift cards ────────────────────────────────────────────────────────── */
  "giftCards.purchase": {
    method: "POST",
    path: "/gift-cards",
    auth: "optional",
    summary: "★ Buy a gift card (demo payment); the email goes to the recipient on the chosen day",
    body: giftCardPurchaseInputSchema,
    response: giftCardPurchaseResponseSchema,
  },
  "giftCards.balance": {
    method: "POST",
    path: "/gift-cards/balance",
    auth: "public",
    summary: "A gift card's balance and expiry by its code (tightly rate-limited)",
    body: giftCardBalanceInputSchema,
    response: giftCardBalanceSchema,
  },
  "giftCards.wallet": {
    method: "GET",
    path: "/gift-cards/wallet",
    auth: "user",
    summary: "The gift cards in my account and my store credit",
    response: giftCardWalletSchema,
  },
  "giftCards.addToWallet": {
    method: "POST",
    path: "/gift-cards/wallet",
    auth: "user",
    summary: "Add a gift card to my account by its code (its balance becomes store credit)",
    body: giftCardBalanceInputSchema,
    response: giftCardWalletSchema,
  },
  "giftCards.removeFromWallet": {
    method: "DELETE",
    path: "/gift-cards/wallet/:id",
    auth: "user",
    summary: "Take a gift card out of my account (the card keeps its balance); idempotent",
    response: null,
  },

  /* ── Admin ─────────────────────────────────────────────────────────────── */
  "admin.kpis": {
    method: "GET",
    path: "/admin/kpis",
    auth: "admin",
    summary: "Dashboard numbers and the 30-day revenue series",
    response: adminKpisSchema,
  },
  "admin.orders.list": {
    method: "GET",
    path: "/admin/orders",
    auth: "admin",
    summary: "All orders, filterable by status, date, number, email or last change",
    query: adminOrderListQuerySchema,
    response: adminOrderListResponseSchema,
  },
  "admin.orders.get": {
    method: "GET",
    path: "/admin/orders/:id",
    auth: "admin",
    summary: "Any order",
    response: orderSchema,
  },
  "admin.orders.updateStatus": {
    method: "PATCH",
    path: "/admin/orders/:id/status",
    auth: "admin",
    summary: "Fulfil, ship (tracking number), deliver or cancel (+ refund)",
    body: updateOrderStatusInputSchema,
    response: orderSchema,
  },
  "admin.returns.list": {
    method: "GET",
    path: "/admin/returns",
    auth: "admin",
    summary: "Returns that need the shop, oldest first",
    response: returnListSchema,
  },
  "admin.returns.update": {
    method: "PATCH",
    path: "/admin/returns/:id",
    auth: "admin",
    summary: "Approve, reject, mark received, refund (demo provider) or send a replacement",
    body: adminReturnUpdateSchema,
    response: returnSchema,
  },
  "admin.support.list": {
    method: "GET",
    path: "/admin/support",
    auth: "admin",
    summary: "Open support requests, oldest first",
    response: supportRequestListSchema,
  },
  "admin.support.answer": {
    method: "PATCH",
    path: "/admin/support/:id",
    auth: "admin",
    summary: "Answer a support request (emailed to the customer) and close it",
    body: adminSupportAnswerSchema,
    response: supportRequestSchema,
  },
  "admin.books.list": {
    method: "GET",
    path: "/admin/books",
    auth: "admin",
    summary: "All books, including inactive ones",
    query: adminBookListQuerySchema,
    response: adminBookListResponseSchema,
  },
  "admin.books.get": {
    method: "GET",
    path: "/admin/books/:id",
    auth: "admin",
    summary: "One book with admin-only fields",
    response: adminBookSchema,
  },
  "admin.books.create": {
    method: "POST",
    path: "/admin/books",
    auth: "admin",
    summary: "Create an edition; enqueues its embedding, revalidates pages",
    body: bookInputSchema,
    response: adminBookSchema,
    status: 201,
  },
  "admin.books.update": {
    method: "PATCH",
    path: "/admin/books/:id",
    auth: "admin",
    summary: "Edit an edition; re-embeds if the text changed, revalidates pages",
    body: bookUpdateInputSchema,
    response: adminBookSchema,
  },
  "admin.books.deactivate": {
    method: "DELETE",
    path: "/admin/books/:id",
    auth: "admin",
    summary: "Soft delete (isActive = false); order history keeps its snapshot",
    response: null,
  },
  "admin.isbnLookup": {
    method: "GET",
    path: "/admin/isbn/:isbn",
    auth: "admin",
    summary: "Look an ISBN up in Open Library to pre-fill the book form",
    response: isbnLookupResponseSchema,
  },
  "admin.authors.search": {
    method: "GET",
    path: "/admin/authors",
    auth: "admin",
    summary: "Typo-tolerant author search for the book form's picker",
    query: authorSearchQuerySchema,
    response: authorSearchResponseSchema,
  },
  "admin.authors.create": {
    method: "POST",
    path: "/admin/authors",
    auth: "admin",
    summary: "Create an author",
    body: authorInputSchema,
    response: authorSchema,
    status: 201,
  },
  "admin.authors.update": {
    method: "PATCH",
    path: "/admin/authors/:id",
    auth: "admin",
    summary: "Edit an author",
    body: authorUpdateInputSchema,
    response: authorSchema,
  },
  "admin.works.create": {
    method: "POST",
    path: "/admin/works",
    auth: "admin",
    summary: "Create a work to group editions under",
    body: workInputSchema,
    response: workSchema,
    status: 201,
  },
  "admin.inventory.list": {
    method: "GET",
    path: "/admin/inventory",
    auth: "admin",
    summary: "Stock levels, thresholds and reserved units",
    query: inventoryQuerySchema,
    response: inventoryResponseSchema,
  },
  "admin.inventory.update": {
    method: "PATCH",
    path: "/admin/inventory/:productId",
    auth: "admin",
    summary: "Restock, correct a count, or change the low-stock threshold",
    body: updateStockInputSchema,
    response: inventoryRowSchema,
  },
  "admin.customers.list": {
    method: "GET",
    path: "/admin/customers",
    auth: "admin",
    summary: "Customers with order counts and lifetime value",
    query: customerListQuerySchema,
    response: customerListResponseSchema,
  },
  "admin.specialOrders.list": {
    method: "GET",
    path: "/admin/special-orders",
    auth: "admin",
    summary: "Customers' requests for books not in the catalog, oldest open first",
    query: adminSpecialOrderListQuerySchema,
    response: adminSpecialOrderListResponseSchema,
  },
  "admin.specialOrders.update": {
    method: "PATCH",
    path: "/admin/special-orders/:id",
    auth: "admin",
    summary: "Answer a request: available (link a catalog book), unavailable, or reopen",
    body: updateSpecialOrderInputSchema,
    response: adminSpecialOrderSchema,
  },
  "admin.collections.list": {
    method: "GET",
    path: "/admin/collections",
    auth: "admin",
    summary: "Every curated collection, live ones first",
    response: adminCollectionListSchema,
  },
  "admin.collections.get": {
    method: "GET",
    path: "/admin/collections/:id",
    auth: "admin",
    summary: "One collection with all its books, active or not",
    response: adminCollectionSchema,
  },
  "admin.collections.create": {
    method: "POST",
    path: "/admin/collections",
    auth: "admin",
    summary: "New curated collection (409 when the slug is taken)",
    body: collectionInputSchema,
    response: adminCollectionSchema,
    status: 201,
  },
  "admin.collections.update": {
    method: "PATCH",
    path: "/admin/collections/:id",
    auth: "admin",
    summary: "Replace a collection: fields, dates and the ordered book list",
    body: collectionInputSchema,
    response: adminCollectionSchema,
  },
  "admin.collections.delete": {
    method: "DELETE",
    path: "/admin/collections/:id",
    auth: "admin",
    summary: "Delete a collection (its books stay in the shop)",
    response: null,
  },
  "admin.searchInsights": {
    method: "GET",
    path: "/admin/search-insights",
    auth: "admin",
    summary: "Top queries, zero-result queries, click-through rate",
    query: searchInsightsQuerySchema,
    response: searchInsightsSchema,
  },
  "admin.uploads.sign": {
    method: "POST",
    path: "/admin/uploads/sign",
    auth: "admin",
    summary: "Signed Cloudinary upload for a custom cover",
    response: uploadSignatureSchema,
  },

  /* ── Health ────────────────────────────────────────────────────────────── */
  "health.live": {
    method: "GET",
    path: "/health",
    auth: "public",
    summary: "Liveness",
    response: healthSchema,
  },
  "health.ready": {
    method: "GET",
    path: "/health/ready",
    auth: "public",
    summary: "Readiness: database and Redis reachable",
    response: healthSchema,
  },
} as const satisfies Record<string, EndpointDef>;

export type Contract = typeof contract;
export type EndpointName = keyof Contract;

/** Parsed response type of an endpoint (`void` for 204s and redirects). */
export type EndpointResponse<N extends EndpointName> = Contract[N]["response"] extends z.ZodType
  ? z.infer<Contract[N]["response"]>
  : void;

/** Request body the client sends (before transforms). */
export type EndpointBody<N extends EndpointName> = Contract[N] extends { body: z.ZodType }
  ? z.input<Contract[N]["body"]>
  : never;

/** Query the client sends (before defaults and coercion). */
export type EndpointQuery<N extends EndpointName> = Contract[N] extends { query: z.ZodType }
  ? z.input<Contract[N]["query"]>
  : never;

/** `"/books/:slug"` → `{ slug: string }`. */
export type PathParams<P extends string> = P extends `${string}:${infer Param}/${infer Rest}`
  ? { [K in Param]: string } & PathParams<`/${Rest}`>
  : P extends `${string}:${infer Param}`
    ? { [K in Param]: string }
    : Record<never, never>;

/** Fills `:params` in an endpoint's path: `buildPath("/books/:slug", { slug: "dune" })`. */
export function buildPath<P extends string>(path: P, params: PathParams<P>): string {
  return path.replace(/:(\w+)/g, (_, key: string) => {
    const value = (params as Record<string, string>)[key];
    if (value === undefined) throw new Error(`Missing path parameter "${key}" for ${path}`);
    return encodeURIComponent(value);
  });
}
