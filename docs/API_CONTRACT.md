# Shelfwise — API contract

> **Generated** from `packages/shared/src/contract.ts` by `pnpm --filter @shelfwise/shared contract:doc`. Don't edit by hand: change the contract, then regenerate.

141 endpoints. The NestJS API implements exactly this list, and the MSW handlers in the website's tests mock exactly this list. Schema names refer to the Zod schemas in `packages/shared` (`BookDetail` = `bookDetailSchema`).

## Conventions

- **Base URL:** `/api/v1` on the API origin. All bodies are JSON.
- **Auth:** access token in `Authorization: Bearer …` (15 min, kept in memory). The refresh token is an httpOnly cookie, sent only to `/auth/refresh` and `/auth/logout`. Guest carts use a signed guest cookie.
- **Money:** integer **cents**, EUR, **gross** (7% VAT included). The client never sends a price; the server always recomputes totals.
- **Pagination:** query `page` (from 1) and `limit` (default 24, max 100); response `{ items, pageInfo: { page, limit, totalItems, totalPages } }`.
- **Query strings:** booleans are `true` / `false`; prices in cents; years as numbers; search `ignore` is comma-separated.
- **Timestamps:** ISO 8601 with offset. Dates (`from`, `to`, revenue series) are `YYYY-MM-DD` in Europe/Berlin.
- **Errors:** every non-2xx response is `ApiError`:

  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Validation failed",
    "details": { "fieldErrors": { "email": ["Enter an email address like name@example.com."] } },
    "requestId": "req_7f3a9c"
  }
  ```

  Validation errors (400) put `ValidationErrorDetails` in `details`: keys are dot paths into the body (`shippingAddress.postalCode`), which the web app maps onto form fields. `requestId` matches the `x-request-id` header and the server logs.

- **Status codes:** 401 = missing/expired access token (client refreshes once, then retries) · 403 = wrong role · 404 = not found **or not yours** (other users' orders) · 409 = conflict (email taken, stock gone) · 429 = rate limited.

## Endpoints

Request column: the query schema for `GET`, the body schema otherwise.

### Catalog

| Method   | Path                     | Auth   | Request              | Response                | What it does                                                                                              |
| -------- | ------------------------ | ------ | -------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `GET`    | `/books`                 | public | `BookListQuery`      | `BookListResponse`      | Catalog with filters, sort and pagination                                                                 |
| `GET`    | `/books/facets`          | public | `CatalogFacetsQuery` | `CatalogFacetsResponse` | Publishers and authors with books in stock (optionally in one genre), for the catalog filters             |
| `GET`    | `/books/:slug`           | public | –                    | `BookDetail`            | One edition with its work, authors and other formats                                                      |
| `GET`    | `/books/:slug/similar`   | public | –                    | `SimilarBooksResponse`  | "Books like this": nearest by embedding, filled up by genre and tags; other editions of the work excluded |
| `GET`    | `/books/:slug/reviews`   | public | `PageQuery`          | `ReviewListResponse`    | Reviews with rating summary                                                                               |
| `POST`   | `/books/:slug/reviews`   | user   | `CreateReviewInput`  | `Review` (201)          | Write or replace the user's review; verified-purchase computed by the server                              |
| `GET`    | `/books/:slug/notify-me` | user   | –                    | `NotifyMeStatus`        | Whether I asked to be emailed when this book is back in stock                                             |
| `POST`   | `/books/:slug/notify-me` | user   | –                    | 204 No Content          | Email me once when this sold-out book is back in stock (409 while in stock); idempotent                   |
| `DELETE` | `/books/:slug/notify-me` | user   | –                    | 204 No Content          | Don't email me about this book after all; idempotent                                                      |
| `GET`    | `/authors/:slug`         | public | –                    | `AuthorDetail`          | Author with all their active books                                                                        |
| `GET`    | `/authors/:slug/follow`  | user   | –                    | `FollowStatus`          | Whether I follow this author                                                                              |
| `POST`   | `/authors/:slug/follow`  | user   | –                    | 204 No Content          | Follow an author: one email per new book of theirs in the shop; idempotent                                |
| `DELETE` | `/authors/:slug/follow`  | user   | –                    | 204 No Content          | Stop following an author; idempotent                                                                      |
| `GET`    | `/genres`                | public | –                    | `GenreTree`             | Genre tree with book counts                                                                               |

### Other

| Method   | Path                                                 | Auth          | Request                 | Response                   | What it does                                                                                                                                                                                                                                                                                                           |
| -------- | ---------------------------------------------------- | ------------- | ----------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/wishlists/shared/:token`                           | public        | –                       | `SharedWishlist`           | A wishlist its owner shared by link (404 once sharing is off)                                                                                                                                                                                                                                                          |
| `GET`    | `/wishlists/shared/:token/claims`                    | guest or user | –                       | `GiftClaims`               | Which books on a shared list buyers marked as bought (hidden from the owner)                                                                                                                                                                                                                                           |
| `POST`   | `/wishlists/shared/:token/claims`                    | guest or user | `GiftClaimInput`        | `GiftClaimToken` (201)     | Mark a book on a shared list as bought (409 if someone did; 403 for the owner)                                                                                                                                                                                                                                         |
| `POST`   | `/wishlists/shared/:token/claims/:productId/release` | guest or user | `GiftClaimToken`        | 204 No Content             | Take back my 'bought' mark, with the token I got for it                                                                                                                                                                                                                                                                |
| `GET`    | `/series/:slug`                                      | public        | –                       | `SeriesDetail`             | A series: its volumes in the shop with numbers, missing numbers, box sets, companions                                                                                                                                                                                                                                  |
| `GET`    | `/series/:slug/owned`                                | user          | –                       | `SeriesOwned`              | Which volumes of this series I bought (a box set counts as its volumes)                                                                                                                                                                                                                                                |
| `GET`    | `/collections`                                       | public        | –                       | `CollectionList`           | Curated shelves showing today (staff picks, book club, seasonal), homepage order                                                                                                                                                                                                                                       |
| `GET`    | `/collections/:slug`                                 | public        | –                       | `Collection`               | One curated collection with every active book and staff's notes (404 when not showing)                                                                                                                                                                                                                                 |
| `GET`    | `/personal/shelves`                                  | guest or user | `PersonalShelvesQuery`  | `PersonalShelves`          | Homepage shelves for this reader: next in a series they bought from, more by their authors, like what they viewed, picked for them, and recently viewed. Signed in: only with consent to personalised suggestions (else recently viewed only), from the account's data; guests: ?viewed= and ?hidden= from the browser |
| `GET`    | `/sitemap`                                           | public        | –                       | `Sitemap`                  | Slugs and last-change times of every active book, and of the authors and series with one, for the web app's sitemap.xml                                                                                                                                                                                                |
| `GET`    | `/tracking/:trackingNumber`                          | public        | –                       | `Tracking`                 | A parcel's tracking (simulated carrier); no names or addresses                                                                                                                                                                                                                                                         |
| `POST`   | `/support/requests`                                  | guest or user | `SupportInput`          | `SupportRequest` (201)     | Contact support or report a problem, optionally about an order, with images                                                                                                                                                                                                                                            |
| `GET`    | `/support/requests`                                  | user          | –                       | `SupportRequestList`       | My support requests and their answers, newest first                                                                                                                                                                                                                                                                    |
| `GET`    | `/special-orders`                                    | user          | –                       | `SpecialOrderList`         | My requests for books that aren't in the catalog, newest first                                                                                                                                                                                                                                                         |
| `POST`   | `/special-orders`                                    | user          | `SpecialOrderInput`     | `SpecialOrder` (201)       | Ask the shop to order a book that isn't in the catalog (409 at 10 open requests)                                                                                                                                                                                                                                       |
| `DELETE` | `/special-orders/:id`                                | user          | –                       | 204 No Content             | Withdraw or clear one of my requests; it is deleted                                                                                                                                                                                                                                                                    |
| `POST`   | `/gift-cards`                                        | guest or user | `GiftCardPurchaseInput` | `GiftCardPurchaseResponse` | ★ Buy a gift card (demo payment); the email goes to the recipient on the chosen day                                                                                                                                                                                                                                    |
| `POST`   | `/gift-cards/balance`                                | public        | `GiftCardBalanceInput`  | `GiftCardBalance`          | A gift card's balance and expiry by its code (tightly rate-limited)                                                                                                                                                                                                                                                    |
| `GET`    | `/gift-cards/wallet`                                 | user          | –                       | `GiftCardWallet`           | The gift cards in my account and my store credit                                                                                                                                                                                                                                                                       |
| `POST`   | `/gift-cards/wallet`                                 | user          | `GiftCardBalanceInput`  | `GiftCardWallet`           | Add a gift card to my account by its code (its balance becomes store credit)                                                                                                                                                                                                                                           |
| `DELETE` | `/gift-cards/wallet/:id`                             | user          | –                       | 204 No Content             | Take a gift card out of my account (the card keeps its balance); idempotent                                                                                                                                                                                                                                            |

### ★ Smart search

| Method | Path              | Auth   | Request              | Response                | What it does                                                  |
| ------ | ----------------- | ------ | -------------------- | ----------------------- | ------------------------------------------------------------- |
| `GET`  | `/search`         | public | `SearchQuery`        | `SearchResponse`        | ★ Hybrid search; returns results plus the interpreted chips   |
| `GET`  | `/search/suggest` | public | `SearchSuggestQuery` | `SearchSuggestResponse` | Instant suggestions (books + authors) for the search dropdown |
| `GET`  | `/search/popular` | public | –                    | `SearchPopularResponse` | Popular searches from SearchLog, for the empty search box     |
| `POST` | `/search/clicks`  | public | `SearchClickInput`   | 204 No Content          | Record a result click for SearchLog                           |

### Auth

| Method | Path                        | Auth           | Request              | Response             | What it does                                                                                         |
| ------ | --------------------------- | -------------- | -------------------- | -------------------- | ---------------------------------------------------------------------------------------------------- |
| `POST` | `/auth/register`            | public         | `RegisterInput`      | `AuthResponse` (201) | Create an account, send the verification email, sign in                                              |
| `POST` | `/auth/login`               | public         | `LoginInput`         | `AuthResponse`       | Email + password; sets the refresh cookie                                                            |
| `POST` | `/auth/refresh`             | refresh cookie | –                    | `AuthResponse`       | Rotate the refresh cookie, return a new access token (30s grace window)                              |
| `POST` | `/auth/logout`              | refresh cookie | –                    | 204 No Content       | Revoke this session and clear the cookie                                                             |
| `POST` | `/auth/logout-all`          | user           | –                    | 204 No Content       | Revoke every session of the user                                                                     |
| `GET`  | `/auth/me`                  | user           | –                    | `Me`                 | The signed-in user's profile                                                                         |
| `POST` | `/auth/verify-email`        | public         | `VerifyEmailInput`   | 204 No Content       | Confirm an email with the token from the link; earlier guest orders with that email join the account |
| `POST` | `/auth/resend-verification` | user           | –                    | 204 No Content       | Send the verification email again                                                                    |
| `POST` | `/auth/forgot-password`     | public         | `EmailOnlyInput`     | 204 No Content       | Email a reset link; always 204 (no account enumeration)                                              |
| `POST` | `/auth/reset-password`      | public         | `ResetPasswordInput` | 204 No Content       | Set a new password with the token from the link; revokes all sessions                                |
| `GET`  | `/auth/google`              | public         | –                    | 302 redirect         | Start Google OAuth (redirects to Google with a state parameter)                                      |
| `GET`  | `/auth/google/callback`     | public         | –                    | 302 redirect         | Google returns here; sets the refresh cookie, redirects to the web app                               |

### Account

| Method   | Path                                          | Auth | Request                      | Response              | What it does                                                                                                                  |
| -------- | --------------------------------------------- | ---- | ---------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `PATCH`  | `/account/profile`                            | user | `UpdateProfileInput`         | `Me`                  | Change name                                                                                                                   |
| `GET`    | `/account/personalization`                    | user | –                            | `Personalization`     | Whether the reader consented to personalised suggestions, and since when                                                      |
| `PATCH`  | `/account/personalization`                    | user | `UpdatePersonalizationInput` | `Personalization`     | Give or withdraw consent to personalised suggestions (off = generic homepage sections)                                        |
| `GET`    | `/account/interests`                          | user | –                            | `Interests`           | Genres the reader picked as interests                                                                                         |
| `PATCH`  | `/account/interests`                          | user | `Interests`                  | `Interests`           | Replace the reader's interests (the whole list)                                                                               |
| `GET`    | `/account/recently-viewed`                    | user | –                            | `RecentlyViewedState` | "Remember books I look at" for this account, and the books remembered (newest first)                                          |
| `PATCH`  | `/account/recently-viewed`                    | user | `UpdateRecentlyViewedInput`  | `RecentlyViewedState` | Switch remembering on or off (off deletes the list) and/or put books at the front (a book just opened, or the browser's list) |
| `DELETE` | `/account/recently-viewed`                    | user | –                            | 204 No Content        | Forget the remembered books; the switch stays as it is                                                                        |
| `GET`    | `/account/dismissed`                          | user | –                            | `Dismissals`          | How many books the reader marked "Not interested"                                                                             |
| `POST`   | `/account/dismissed`                          | user | `DismissInput`               | 204 No Content        | "Not interested": leave this book (every edition) off the personal shelves; idempotent                                        |
| `DELETE` | `/account/dismissed/:productId`               | user | –                            | 204 No Content        | Undo "Not interested" for this book; idempotent                                                                               |
| `DELETE` | `/account/dismissed`                          | user | –                            | 204 No Content        | Show every "Not interested" book again                                                                                        |
| `GET`    | `/account/wishlists`                          | user | –                            | `Wishlists`           | The reader's wishlists, main one first, each with today's price and stock                                                     |
| `POST`   | `/account/wishlist`                           | user | `WishlistAddInput`           | 204 No Content        | The heart: put an edition on the main wishlist; idempotent                                                                    |
| `DELETE` | `/account/wishlist/:productId`                | user | –                            | 204 No Content        | The heart: take an edition off every wishlist; idempotent                                                                     |
| `POST`   | `/account/wishlists`                          | user | `WishlistCreateInput`        | `WishlistList` (201)  | Start a named wishlist (20 max, names unique per account)                                                                     |
| `PATCH`  | `/account/wishlists/:listId`                  | user | `WishlistUpdateInput`        | `WishlistList`        | Rename a wishlist, share it by link (a new link each time) or stop, turn restock / price emails on or off                     |
| `DELETE` | `/account/wishlists/:listId`                  | user | –                            | 204 No Content        | Delete a wishlist and its entries (not the main one); idempotent                                                              |
| `POST`   | `/account/wishlists/:listId/items`            | user | `WishlistItemAddInput`       | 204 No Content        | Put an edition on this wishlist, with an optional note; idempotent                                                            |
| `PATCH`  | `/account/wishlists/:listId/items/:productId` | user | `WishlistItemUpdateInput`    | 204 No Content        | Change an entry's note, or move it to another of my wishlists                                                                 |
| `DELETE` | `/account/wishlists/:listId/items/:productId` | user | –                            | 204 No Content        | Take an edition off this wishlist; idempotent                                                                                 |
| `GET`    | `/account/bookshelf`                          | user | –                            | `Bookshelf`           | My bookshelf: every entry, the tags in use and my reading goals                                                               |
| `GET`    | `/account/bookshelf/book/:productId`          | user | –                            | `ShelfBook`           | This title on my shelf (any edition) and my paid orders with it                                                               |
| `POST`   | `/account/bookshelf`                          | user | `ShelfAddInput`              | `ShelfEntry` (201)    | Put a book on my shelf: from the shop or from elsewhere (409 if the title is there)                                           |
| `PATCH`  | `/account/bookshelf/:id`                      | user | `ShelfUpdateInput`           | `ShelfEntry`          | Change status, dates, progress, rating, notes, tags, owned or the edition                                                     |
| `DELETE` | `/account/bookshelf/:id`                      | user | –                            | 204 No Content        | Take a book off my shelf; idempotent                                                                                          |
| `POST`   | `/account/bookshelf/import`                   | user | `ShelfImportInput`           | `ShelfImportResult`   | Import rows read from a CSV (ours or Goodreads); existing books keep my data                                                  |
| `POST`   | `/account/bookshelf/goals`                    | user | `ReadingGoalInput`           | 204 No Content        | Set a year's reading goal (target null removes it)                                                                            |
| `GET`    | `/account/addresses`                          | user | –                            | `SavedAddresses`      | My saved addresses, the default first                                                                                         |
| `POST`   | `/account/addresses`                          | user | `SavedAddressInput`          | `SavedAddress` (201)  | Save an address (one I already have comes back instead; 409 at 10)                                                            |
| `PATCH`  | `/account/addresses/:id`                      | user | `SavedAddressUpdate`         | `SavedAddress`        | Change a saved address, its label, or make it the default                                                                     |
| `DELETE` | `/account/addresses/:id`                      | user | –                            | 204 No Content        | Delete a saved address (the next one becomes the default); idempotent                                                         |
| `GET`    | `/account/following`                          | user | –                            | `FollowedAuthors`     | The authors I follow, newest first, with how many books each has in the shop                                                  |
| `POST`   | `/account/password`                           | user | `ChangePasswordInput`        | 204 No Content        | Change (or set a first) password                                                                                              |
| `DELETE` | `/account`                                    | user | `DeleteAccountInput`         | 204 No Content        | Delete the account; orders are anonymized, not deleted                                                                        |

### Cart

| Method   | Path                                   | Auth          | Request               | Response | What it does                                                            |
| -------- | -------------------------------------- | ------------- | --------------------- | -------- | ----------------------------------------------------------------------- |
| `GET`    | `/cart`                                | guest or user | –                     | `Cart`   | The current cart; prices recomputed on every read                       |
| `POST`   | `/cart/items`                          | guest or user | `AddCartItemInput`    | `Cart`   | Add a book (quantity capped by stock); never takes a price              |
| `PATCH`  | `/cart/items/:itemId`                  | guest or user | `UpdateCartItemInput` | `Cart`   | Change a line's quantity and/or gift options                            |
| `DELETE` | `/cart/items/:itemId`                  | guest or user | –                     | `Cart`   | Remove a line                                                           |
| `POST`   | `/cart/items/:itemId/move-to-wishlist` | user          | –                     | `Cart`   | Put a line's book on my main wishlist and take the line out of the cart |

### Checkout, orders & payments

| Method   | Path                                | Auth             | Request               | Response                 | What it does                                                                                               |
| -------- | ----------------------------------- | ---------------- | --------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `POST`   | `/checkout`                         | guest or user    | `CheckoutInput`       | `CheckoutResponse` (201) | ★ Create a PENDING order + manual-capture PaymentIntent from the cart                                      |
| `POST`   | `/checkout/quote`                   | guest or user    | `CheckoutQuoteInput`  | `CheckoutQuote`          | The checkout summary with a promo code (shipping only), gift cards and store credit applied                |
| `GET`    | `/checkout/places`                  | public           | `PlacesQuery`         | `Places`                 | The towns of a postal code, for checkout's suggestions (looked up at OpenPLZ, cached)                      |
| `GET`    | `/orders`                           | user             | `OrderListQuery`      | `OrderListResponse`      | The user's own orders, newest first                                                                        |
| `GET`    | `/orders/:number`                   | user             | –                     | `Order`                  | One of the user's own orders (404 for anyone else's)                                                       |
| `GET`    | `/orders/:number/status`            | guest or user    | –                     | `OrderStatusResponse`    | Order status for the confirmation page to poll; no personal data                                           |
| `POST`   | `/orders/:number/payment`           | guest or user    | –                     | `OrderPaymentResponse`   | ★ Retry or change the payment of my PENDING order: its PaymentIntent's client secret again (409 once paid) |
| `POST`   | `/orders/:number/cancel`            | user             | `OrderCancelInput`    | `Order`                  | ★ Cancel my order, or one line of it, before payment is captured (PENDING / AUTHORIZED)                    |
| `PATCH`  | `/orders/:number/delivery`          | user             | `OrderDeliveryUpdate` | `Order`                  | Change my order's address (until dispatch) or shipping method (until payment)                              |
| `POST`   | `/orders/:number/buy-again`         | user             | –                     | `BuyAgainResult`         | Put an order's books back in my cart (sold-out ones are listed, not added)                                 |
| `GET`    | `/orders/:number/returns`           | user             | –                     | `ReturnList`             | The returns of one of my orders, newest first                                                              |
| `POST`   | `/orders/:number/returns`           | user             | `ReturnInput`         | `Return` (201)           | ★ Return books: reason, photos, refund or replacement (eligibility checked)                                |
| `GET`    | `/orders/:number/returns/:id/label` | user             | –                     | PDF (`application/pdf`)  | The return label (demo carrier) as a PDF                                                                   |
| `GET`    | `/orders/:number/invoice`           | guest or user    | `InvoiceQuery`        | PDF (`application/pdf`)  | The invoice (Rechnung) as a PDF: the owner, or the signed link from the email                              |
| `POST`   | `/payments/webhook`                 | Stripe signature | –                     | 204 No Content           | ★ Stripe webhook (raw body, signature checked, idempotent per event id)                                    |
| `POST`   | `/payments/demo/confirm`            | guest or user    | `DemoConfirmInput`    | `DemoConfirmResponse`    | ★ Demo provider: confirm a PaymentIntent with a simulated method (card, PayPal, wallets, SEPA, Klarna)     |
| `GET`    | `/payments/methods`                 | user             | –                     | `SavedPaymentMethods`    | My saved payment methods (brand, last 4, expiry; never a full number)                                      |
| `DELETE` | `/payments/methods/:id`             | user             | –                     | 204 No Content           | Remove a saved payment method; idempotent                                                                  |

### Admin (role ADMIN)

| Method   | Path                          | Auth      | Request                      | Response                        | What it does                                                                 |
| -------- | ----------------------------- | --------- | ---------------------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| `GET`    | `/admin/kpis`                 | **admin** | –                            | `AdminKpis`                     | Dashboard numbers and the 30-day revenue series                              |
| `GET`    | `/admin/orders`               | **admin** | `AdminOrderListQuery`        | `AdminOrderListResponse`        | All orders, filterable by status, date, number, email or last change         |
| `GET`    | `/admin/orders/:id`           | **admin** | –                            | `Order`                         | Any order                                                                    |
| `PATCH`  | `/admin/orders/:id/status`    | **admin** | `UpdateOrderStatusInput`     | `Order`                         | Fulfil, ship (tracking number), deliver or cancel (+ refund)                 |
| `GET`    | `/admin/returns`              | **admin** | –                            | `ReturnList`                    | Returns that need the shop, oldest first                                     |
| `PATCH`  | `/admin/returns/:id`          | **admin** | `AdminReturnUpdate`          | `Return`                        | Approve, reject, mark received, refund (demo provider) or send a replacement |
| `GET`    | `/admin/support`              | **admin** | –                            | `SupportRequestList`            | Open support requests, oldest first                                          |
| `PATCH`  | `/admin/support/:id`          | **admin** | `AdminSupportAnswer`         | `SupportRequest`                | Answer a support request (emailed to the customer) and close it              |
| `GET`    | `/admin/books`                | **admin** | `AdminBookListQuery`         | `AdminBookListResponse`         | All books, including inactive ones                                           |
| `GET`    | `/admin/books/:id`            | **admin** | –                            | `AdminBook`                     | One book with admin-only fields                                              |
| `POST`   | `/admin/books`                | **admin** | `BookInput`                  | `AdminBook` (201)               | Create an edition; enqueues its embedding, revalidates pages                 |
| `PATCH`  | `/admin/books/:id`            | **admin** | `BookUpdateInput`            | `AdminBook`                     | Edit an edition; re-embeds if the text changed, revalidates pages            |
| `DELETE` | `/admin/books/:id`            | **admin** | –                            | 204 No Content                  | Soft delete (isActive = false); order history keeps its snapshot             |
| `GET`    | `/admin/isbn/:isbn`           | **admin** | –                            | `IsbnLookupResponse`            | Look an ISBN up in Open Library to pre-fill the book form                    |
| `GET`    | `/admin/authors`              | **admin** | `AuthorSearchQuery`          | `AuthorSearchResponse`          | Typo-tolerant author search for the book form's picker                       |
| `POST`   | `/admin/authors`              | **admin** | `AuthorInput`                | `Author` (201)                  | Create an author                                                             |
| `PATCH`  | `/admin/authors/:id`          | **admin** | `AuthorUpdateInput`          | `Author`                        | Edit an author                                                               |
| `POST`   | `/admin/works`                | **admin** | `WorkInput`                  | `Work` (201)                    | Create a work to group editions under                                        |
| `GET`    | `/admin/inventory`            | **admin** | `InventoryQuery`             | `InventoryResponse`             | Stock levels, thresholds and reserved units                                  |
| `PATCH`  | `/admin/inventory/:productId` | **admin** | `UpdateStockInput`           | `InventoryRow`                  | Restock, correct a count, or change the low-stock threshold                  |
| `GET`    | `/admin/customers`            | **admin** | `CustomerListQuery`          | `CustomerListResponse`          | Customers with order counts and lifetime value                               |
| `GET`    | `/admin/special-orders`       | **admin** | `AdminSpecialOrderListQuery` | `AdminSpecialOrderListResponse` | Customers' requests for books not in the catalog, oldest open first          |
| `PATCH`  | `/admin/special-orders/:id`   | **admin** | `UpdateSpecialOrderInput`    | `AdminSpecialOrder`             | Answer a request: available (link a catalog book), unavailable, or reopen    |
| `GET`    | `/admin/collections`          | **admin** | –                            | `AdminCollectionList`           | Every curated collection, live ones first                                    |
| `GET`    | `/admin/collections/:id`      | **admin** | –                            | `AdminCollection`               | One collection with all its books, active or not                             |
| `POST`   | `/admin/collections`          | **admin** | `CollectionInput`            | `AdminCollection` (201)         | New curated collection (409 when the slug is taken)                          |
| `PATCH`  | `/admin/collections/:id`      | **admin** | `CollectionInput`            | `AdminCollection`               | Replace a collection: fields, dates and the ordered book list                |
| `DELETE` | `/admin/collections/:id`      | **admin** | –                            | 204 No Content                  | Delete a collection (its books stay in the shop)                             |
| `GET`    | `/admin/search-insights`      | **admin** | `SearchInsightsQuery`        | `SearchInsights`                | Top queries, zero-result queries, click-through rate                         |
| `POST`   | `/admin/uploads/sign`         | **admin** | –                            | `UploadSignature`               | Signed Cloudinary upload for a custom cover                                  |

### Health

| Method | Path            | Auth   | Request | Response | What it does                            |
| ------ | --------------- | ------ | ------- | -------- | --------------------------------------- |
| `GET`  | `/health`       | public | –       | `Health` | Liveness                                |
| `GET`  | `/health/ready` | public | –       | `Health` | Readiness: database and Redis reachable |

## Realtime: Socket.IO namespace `/admin`

Admins only: the access token is checked on every (re)connect (`auth` is a function returning a fresh token). Events are emitted after the database commit.

Served by the API (`AdminGateway`, `apps/api/src/modules/events`) on its own HTTP server, default path `/socket.io`, websocket transport, CORS = `WEB_ORIGIN`. Server → client only. Handshake: `auth.token` must be a valid access token (JWT, HS256, 15 min) whose user is an ADMIN in the database at that moment; otherwise `connect_error` with the message `Admins only`. The server disconnects the socket when its token expires (reason `io server disconnect`), and the client reconnects with a fresh token.

| Event                  | Payload                   |
| ---------------------- | ------------------------- |
| `order.created`        | `OrderCreatedEvent`       |
| `order.paid`           | `OrderPaidEvent`          |
| `order.status_changed` | `OrderStatusChangedEvent` |
| `stock.low`            | `StockLowEvent`           |

When each is sent (always after the commit):

- `order.created`: checkout, once the order's payment has started (an order whose payment couldn't start is deleted and never announced).
- `order.status_changed`: every status change, whoever made it (Stripe webhooks, the expiry sweep, admin actions). `transitionOrder()` records it on the transaction and `OrderTransactions.run()` sends it after the commit; a rollback sends nothing.
- `order.paid`: the capture webhook, in addition to its `order.status_changed` (AUTHORIZED → PAID).
- `stock.low`: once per threshold crossing, after the alert's claim commits.

Delivery: the API's Socket.IO Redis adapter shares every broadcast between API instances, and the worker (expiry sweep, low-stock checks), which has no socket server, publishes with `@socket.io/redis-emitter`; the adapter delivers to the admins on every instance. Channels are prefixed with `SOCKET_IO_REDIS_KEY`. With Redis down, each API instance still delivers its own events to its own admins; the worker's are lost (logged).

Payloads are the `packages/shared` schemas (`adminSocketEvents`), checked three times: the API parses every payload before sending and sends the parsed copy (fields outside the schema, such as a customer's email, are stripped); the e2e suite fails any test in which real code publishes a payload that doesn't match (`apps/api/test/setup/admin-event-contract.ts`); the web client parses again and drops anything malformed.

## Web app routes the API calls

| Method | Path (web origin) | Auth                 | What it does                                                                                                                          |
| ------ | ----------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/api/revalidate` | shared secret header | Admin writes revalidate ISR cache tags: `books`, `genres`, `collections`, `book:{slug}`, `work:{id}`, `author:{slug}`, `genre:{slug}` |
