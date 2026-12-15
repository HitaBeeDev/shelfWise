# Shelfwise

A bilingual (English and German) bookshop, built as a portfolio project. The catalog grows from Open Library as people browse and search, and hybrid pgvector and full-text search ranks the results. A Next.js frontend and a NestJS API share one typed contract. Checkout is transactional, and a separate worker runs background jobs.

**[Live demo](https://shelfwise-project.vercel.app)**. Registration is deliberately left out, with GDPR principles in mind. _Explore the demo_ creates a private copy of a demo account, with orders, wishlists and a bookshelf. The copy is deleted on sign-out or after 24 hours of inactivity.

![Shelfwise homepage](.github/screenshots/homepage.webp)

## Architecture

```mermaid
flowchart LR
    Browser --> |HTML| Web["Next.js"]
    Browser <--> |REST, WebSocket| API["NestJS API"]
    Web <--> |catalog reads, revalidation| API
    API --> PG[("PostgreSQL<br/>pgvector")]
    API <--> Redis[("Redis")]
    Redis <--> |BullMQ, pub/sub| Worker
    Worker --> PG
    API --> |rate-limited| OL["Open Library"]
    API <--> |intents, webhooks| Pay["Stripe / demo gateway"]
    Worker --> |capture| Pay
    Worker --> Mail["Resend / SMTP"]
```

- **Pages.** Next.js renders public pages on the server and caches them by tag. Signed-in pages call the API from the browser.
- **API.** Search, cart, order placement, authorisation, stock reservation and webhooks run synchronously. Captures, emails, embeddings and sweeps are queued for the worker, which boots the same Nest modules without HTTP.
- **Data.** PostgreSQL is the source of truth. Redis holds queues, refresh sessions, rate limits, cached responses and Socket.IO pub/sub.
- **Vercel deployment.** The live site runs the API inside a Next.js route handler. There is no worker there, so [jobs run inline](apps/api/src/serverless-jobs.ts) after the response.

## Technical Highlights

**Search and data**

- **Hybrid retrieval.** Up to ten ranked lists run under the same SQL filters: vector, weighted `tsvector`, trigram titles, translated titles, authors and series. [Reciprocal Rank Fusion](apps/api/src/modules/search/rank-fusion.ts) with k = 60 merges them by rank, so incompatible scores never need calibrating.
- **Query understanding.** A [deterministic parser](apps/api/src/modules/search/parse-query.ts) turns _"ein spannender Krimi unter 12 Euro"_ into genre and price filters and embeds only the remaining words. Vector hits need [supporting evidence or a distance ≤ 0.54](apps/api/src/modules/search/relevance-floor.ts). Otherwise search falls back to spelling corrections, then popular books.
- **Embeddings.** A quantized multilingual MiniLM runs in-process (ONNX, 384 dimensions). A [content hash and model key](apps/api/src/embeddings/embedding.jobs.ts) mark vectors stale. New search candidates are embedded inline so they rank in the same request, and browsed books are queued.
- **On-demand ingestion.** Open Library records pass [edition checks](apps/api/src/modules/open-library/normalize) and are deduplicated by ISBN, work and author. Concurrent inserts [retry against the winning row](apps/api/src/modules/open-library/live-catalog/live-book-store.service.ts). A [Lua script](apps/api/src/modules/open-library/client/acquire-slot-script.ts) rate-limits across instances. Identical requests are coalesced, and stale-while-revalidate caching with a shared 429 cool-down keeps a slow upstream away from shoppers.

**Transactions and consistency**

- **Stock reservation.** After card authorisation, [rows are locked in ID order](apps/api/src/modules/payments/authorized-payment.handler.ts) and decremented all or nothing, before any capture. The fixed order prevents deadlocks. In a test, ten orders race for three copies and exactly three succeed.
- **Payment events.** Delivery is at-least-once and processing is idempotent. The [event ID and its effects](apps/api/src/modules/payments/payment-events.service.ts) commit in one transaction, so duplicates hit the primary key and failures roll back both. Captures use idempotency keys, exponential backoff and per-order job IDs, and a [sweep](apps/api/src/modules/payments/capture-requeue.service.ts) re-queues any that Redis never received.

**API and authentication**

- **Executable contract.** [131 endpoints](packages/shared/src/contract.ts) declare Zod schemas and one of six access levels. That definition drives the [global auth guard](apps/api/src/modules/auth/contract-auth.guard.ts), rate-limit tiers, the typed client, response validation and MSW mocks. A conformance test fails if the API drifts.
- **Sessions.** The access token lives only in memory, and the refresh token in an httpOnly cookie. A [Lua compare-and-swap](apps/api/src/modules/auth/session-rotation.ts) rotates refresh tokens and revokes the session on reuse. [Web Locks](apps/web/src/lib/auth/refresh/run-exclusive.ts) serialise refreshes across tabs, so parallel tabs don't look like theft.

**Frontend**

- **Rendering.** Next.js 16 Cache Components serve uncached book pages a static shell, then cache them by tag. API writes [invalidate tags](apps/api/src/cache/cache-invalidation.service.ts) in Redis and Next.js together. Homepage sections [stream independently](apps/web/src/components/shop/home/StreamedSection.tsx) behind their own Suspense and error boundaries. A [proxy](apps/web/src/proxy.ts) gives each page one URL per language, and the [German messages](apps/web/src/i18n/messages/de.ts) fail to compile when a key is missing.
- **Client state.** TanStack Query holds server state and Zustand holds UI state. Cart updates are optimistic. Their mutations [share one scope](apps/web/src/lib/queries/cart/use-cart-mutation.ts), so they run in order, and the store reconciles with the server once the queue is empty.
- **Live admin feed.** Order events are [published after commit](apps/api/src/modules/events/order-transactions.ts) over Redis and Socket.IO. The [client](apps/web/src/lib/use-order-feed/connect-order-feed.ts) reconnects with jittered backoff and a fresh token, including after server-side closes that Socket.IO doesn't retry, then fetches the orders it missed.

## Tech Stack

| Responsibility     | Technologies                                                            |
| ------------------ | ----------------------------------------------------------------------- |
| Frontend           | Next.js 16.4, React 19.3, Tailwind CSS 4.3, TanStack Query 5, Zustand 5 |
| Backend            | NestJS 12, Zod 4, OpenAPI, Pino                                         |
| Database           | PostgreSQL 17, Prisma 7.10                                              |
| Search and ML      | pgvector, `pg_trgm`, Transformers.js 4, multilingual MiniLM             |
| Jobs and real time | Redis, BullMQ 6, Socket.IO 4                                            |
| Auth and payments  | JWT (jose), Argon2id, Stripe test mode, demo gateway                    |
| Testing            | Vitest, Supertest, Playwright, axe-core, MSW 3                          |
| Tooling            | TypeScript 6, Turborepo, pnpm 12, ESLint 10, Husky                      |
| Deployment         | Live: Vercel, Neon, Upstash. Configured: Render blueprint, Sentry       |

## Engineering Decisions

| Decision                                                | Benefit                                                         | Trade-off                                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Exact vector scan, no HNSW                              | Filters run first, so strict queries never come up short        | Linear cost: 4.6 ms p50 at 3,062 editions, in a padded copy of the local database |
| Vectors and full text in Postgres                       | One query for filters, stock and ranking, with no index to sync | Ranking logic is split between SQL and TypeScript                                 |
| Local inference, no embedding API                       | No per-query cost or network hop                                | Weak on tone. The API peaked at 504 MiB with the model loaded (local Linux VM)    |
| Authorise, reserve, then capture                        | A buyer who loses the last copy is never charged                | Capture can fail separately, so it needs retries and a sweep                      |
| Access token in memory only                             | No token in local storage or readable cookies                   | Personal pages can't render user data on the server                               |
| Redis: cache and limits fail open, sessions fail closed | Browsing, search, cart and order placement keep working         | No rate limits. Sign-in and refresh return 503. Captures wait until Redis returns |
| Separate worker                                         | Slow jobs never hold a request open                             | One more service. On Vercel, jobs run inline instead                              |

## Quality & Performance

| Area             | Result (local, November–December 2026)                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Tests            | API: 1,193 unit and 469 integration (real Postgres and Redis). Web: 407. Data pipeline: 145                                     |
| API coverage     | 91% lines and 79% branches (unit and integration combined)                                                                      |
| Accessibility    | Automated axe checks, WCAG 2.2 A/AA rules, on five flows in light and dark. No manual audit                                     |
| Search relevance | nDCG@10 over 45 labelled queries: hybrid 0.692, vector 0.593, keyword 0.553                                                     |
| Search latency   | Hybrid ranking 7.1 ms p50 (374 books, uncached). End to end: 0.8–5.3 s when a search waits for Open Library, 3–4 ms on a repeat |
| Response cache   | Over HTTP: 0.5–0.7 ms p50 on a hit, 1.3–5.6 ms on a miss                                                                        |
| Lighthouse       | Desktop: Performance 99, Accessibility 96. Mobile: Performance 87, Accessibility 96. Best Practices 96 and SEO 100 on both      |

The search evaluation ([`search-eval/`](search-eval/queries.json)) fails if hybrid stops beating both single modes.

**Known limitations:**

- There is no CI. Pre-commit hooks lint staged files, and everything else is run by hand.
- Parallel integration runs sometimes fail one to three tests that pass alone, because the test files share a database.
- `render.yaml` defines only the API, without the worker.
- A first search for books new to the shop waits 1–6 s on Open Library.
- Mood queries with no matching words, such as "a short book for a train ride", rank poorly.

## Screenshots

|                                                                      |                                                             |
| -------------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Catalog with filters](.github/screenshots/catalog.webp)            | ![Book details page](.github/screenshots/book-details.webp) |
| ![Checkout](.github/screenshots/checkout.webp)                       | ![Demo account overview](.github/screenshots/account.webp)  |
| ![Bookshelf with a reading goal](.github/screenshots/bookshelf.webp) | ![Catalog in dark mode](.github/screenshots/dark-mode.webp) |

## Development

Requires Node.js 24, pnpm 12, PostgreSQL 17 with pgvector, and Redis. The scripts assume macOS with Homebrew.

```bash
pnpm install && node scripts/setup-env.mjs && pnpm db:setup
OPEN_LIBRARY_CONTACT_EMAIL="<your email>" pnpm fetch:sources && pnpm normalize
pnpm --filter @shelfwise/api model:download && pnpm --filter @shelfwise/api db:deploy && pnpm --filter @shelfwise/api db:seed
pnpm dev   # migrations, then web :3000, API :4000 and the worker
```

## Attribution

Book data and covers come from [Open Library](https://openlibrary.org). Awards come from Wikidata (CC0), and author photos from Wikimedia Commons, credited under each photo. Payments and deliveries are simulated, and prices and stock are generated.
