# Shelfwise

A bilingual (English and German) bookshop whose catalog starts from a small seed and grows live from Open Library. Books are validated, embedded and made sellable as shoppers browse or search, then ranked by a hybrid pgvector and full-text engine. A Next.js front end and a NestJS API share one typed contract, and a separate worker handles payment capture, email and background embeddings.

![Shelfwise homepage](docs/screenshots/homepage.webp)

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>TanStack Query, Zustand"]
    Web["Next.js<br/>Server Components, tag cache"]
    API["NestJS API<br/>REST, Socket.IO, ONNX inference"]
    Worker["Worker<br/>BullMQ processors, sweeps"]
    PG[("PostgreSQL<br/>relational, tsvector, pgvector")]
    Redis[("Redis<br/>sessions, queues, cache, limits")]
    OL["Open Library"]
    Pay["Stripe or demo gateway"]
    Mail["SMTP or Resend"]

    Browser -->|HTML| Web
    Browser <-->|REST, WebSocket| API
    Web <-->|catalog reads, tag revalidation| API
    API --> PG
    API <--> Redis
    Redis <-->|jobs, pub/sub| Worker
    Worker --> PG
    API -->|rate-limited reads| OL
    API <-->|intents, signed webhooks| Pay
    Worker -->|capture| Pay
    Worker --> Mail
```

Next.js renders and caches public pages; signed-in pages call the API from the browser. The API handles requests and only enqueues jobs; the worker boots the same modules without an HTTP server and runs them. PostgreSQL is the source of truth. Redis holds sessions, queues, rate-limit counters and cached responses, but is never the system of record for orders or books.

## Technical Highlights

### Search and data

- **Hybrid retrieval.** Up to ten ranked lists (cosine similarity, weighted `tsvector`, trigram titles, misspelt authors, series and more) run over the same SQL filters and merge through [Reciprocal Rank Fusion](apps/api/src/modules/search/rank-fusion.ts). Using ranks avoids calibrating incompatible scores.
- **Query understanding.** A [deterministic parser](apps/api/src/modules/search/parse-query.ts) turns _"ein spannender Krimi unter 12 Euro"_ into genre and price constraints, so only the remaining words are embedded. A final guard re-checks every result.
- **Relevance floor.** Nearest-neighbour search always returns something. Vector hits therefore need [supporting evidence](apps/api/src/modules/search/relevance-floor.ts), or a measured distance of at most 0.54; otherwise search falls back to spelling corrections and popular books.
- **Embedding lifecycle.** A quantized 384-dimension MiniLM model runs in-process. [Content hash and model key](apps/api/src/embeddings/embedding.jobs.ts) decide what is stale. New search candidates are embedded inline so they can be ranked immediately; browsed books are queued.
- **On-demand ingestion.** Open Library records must pass [edition checks](apps/api/src/modules/open-library/normalize), then are deduplicated by ISBN, work and author. Concurrent inserts [resolve unique-key conflicts](apps/api/src/modules/open-library/live-catalog/live-book-store.service.ts) by retrying against the winning row.
- **Upstream protection.** A [Lua script](apps/api/src/modules/open-library/client/acquire-slot-script.ts) allocates request slots across API instances. Request coalescing, stale-while-revalidate caching and a shared cool-down keep a slow upstream from stalling every shopper.

### Transactions and consistency

- **Stock reservation.** After card authorisation, product rows are [locked in ID order](apps/api/src/modules/payments/authorized-payment.handler.ts) and decremented all or nothing, before any money is captured. A test authorises ten orders at once for three copies; exactly three succeed.
- **Idempotent webhooks.** The [event ID and its effects](apps/api/src/modules/payments/payment-events.service.ts) commit in one transaction. Duplicates hit the primary key, and failures roll back both so a retry starts clean.
- **Capture recovery.** Captures use idempotency keys and exponential backoff. A [sweep](apps/api/src/modules/payments/capture-requeue.service.ts) re-queues any that Redis never received; per-order job IDs make it safe to repeat.

### Platform and front end

- **Executable contract.** [131 endpoints](packages/shared/src/contract.ts) are declared once with Zod schemas and access levels. That definition drives the [global auth guard](apps/api/src/modules/auth/contract-auth.guard.ts), rate-limit tiers, the typed client and response validation.
- **Refresh-token rotation.** A [Lua compare-and-rotate](apps/api/src/modules/auth/session-rotation.ts) detects token reuse and revokes the session. In the browser, [Web Locks](apps/web/src/lib/auth/refresh/run-exclusive.ts) serialise refreshes so parallel tabs don't look like theft.
- **Coordinated caching.** Writes [invalidate matching tags](apps/api/src/cache/cache-invalidation.service.ts) in both Redis and Next.js. API cache keys include a response-schema fingerprint, so a deploy never reads entries of an older shape.
- **Streaming with isolation.** Homepage sections [stream independently](apps/web/src/components/shop/home/StreamedSection.tsx), each behind its own Suspense and error boundary, so a slow or failed shelf doesn't block the page.
- **Optimistic cart.** Zustand updates immediately, while TanStack Query [serialises mutations](apps/web/src/lib/queries/cart/use-cart-mutation.ts) and reconciles with the server once the queue is empty.
- **Live admin feed.** Order status events are [published after commit](apps/api/src/modules/events/order-transactions.ts) through Redis and Socket.IO. Clients reconnect with backoff and fetch the orders they missed.

## Tech Stack

| Responsibility      | Technologies                                                  |
| ------------------- | ------------------------------------------------------------- |
| Front end           | Next.js 16, React 19, Tailwind CSS 4, TanStack Query, Zustand |
| API                 | NestJS 12, Zod 4, OpenAPI, Pino                               |
| Data                | PostgreSQL 17, Prisma 7, raw SQL migrations                   |
| Search and ML       | pgvector, `pg_trgm`, Transformers.js, multilingual MiniLM     |
| Async and real time | Redis, BullMQ, Socket.IO                                      |
| Auth and payments   | JWT, Argon2id, Stripe test mode                               |
| Testing             | Vitest, Supertest, Playwright, axe, MSW                       |
| Tooling             | TypeScript 6, Turborepo, pnpm workspaces, ESLint, Husky       |
| Deployment config   | Vercel, Render, Neon, Upstash, Sentry                         |

## Engineering Decisions

| Decision                                       | What it gives                                                        | What it costs                                                          |
| ---------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Exact vector scan, no HNSW index               | Strict filters never starve results; 4.6 ms at 3,062 editions        | Linear growth; needs revisiting at tens of thousands of books          |
| Vectors and full text in PostgreSQL            | Filters, stock and ranking share one database, with no index to sync | Ranking logic lives in SQL and application code                        |
| Local inference instead of an embedding API    | No per-query cost, key or extra network dependency                   | A small model that misses tone, and roughly 500 MiB of process memory  |
| Authorise, reserve, then capture               | A buyer who loses the last copy is never charged                     | Capture can fail separately, so it needs retries and sweeps            |
| Access token in browser memory only            | No token in local storage or readable cookies                        | Account and admin pages can't be rendered with user data on the server |
| Redis fails open for reads and closed for auth | Browsing, search and checkout survive an outage                      | No rate limiting and no sign-in until Redis returns                    |

Alternatives and measurements are in the [decision records](docs/DECISIONS.md).

## Quality & Performance

| Area                | Verified result                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| API tests           | 1,202 unit and 483 integration, against real PostgreSQL and Redis; 91% line, 79% branch coverage |
| Other tests         | 413 web, 145 data pipeline                                                                       |
| Accessibility       | axe on five shopping flows, light and dark, WCAG 2.2 A and AA rules                              |
| Search relevance    | nDCG@10 of 0.69 hybrid, 0.59 vector, 0.55 keyword, over 45 labelled queries                      |
| Search latency      | 7.1 ms p50 ranking; 0.8–5.3 s when a first search waits for Open Library                         |
| API cache           | 0.5–0.7 ms p50 on a hit, 1.3–5.6 ms on a miss                                                    |
| Lighthouse, desktop | Performance 99, Accessibility 96, Best Practices 96, SEO 100                                     |
| Lighthouse, mobile  | Performance 87, Accessibility 96, Best Practices 96, SEO 100                                     |

All figures are local measurements ([performance](docs/PERFORMANCE.md), [search evaluation](docs/SEARCH.md)). Request IDs link error responses to logs, which redact personal data. Strict TypeScript and type-aware linting are enforced locally; pre-commit hooks lint staged files, and the search evaluation fails if hybrid stops winning.

Still open: there is no CI pipeline, parallel integration runs are [occasionally flaky](docs/DEVELOPMENT.md#known-test-issues), and the Render blueprint [omits the worker](docs/DEPLOYMENT.md#known-gaps).

## Screenshots

<details>
<summary>Catalog, book, checkout and dark mode</summary>

|                                                             |                                                          |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| ![Book catalog with filters](docs/screenshots/catalog.webp) | ![Book details page](docs/screenshots/book-details.webp) |
| ![First step of checkout](docs/screenshots/checkout.webp)   | ![Catalog in dark mode](docs/screenshots/dark-mode.webp) |

</details>

<details>
<summary>Account, wishlist and bookshelf</summary>

|                                                                   |                                             |
| ----------------------------------------------------------------- | ------------------------------------------- |
| ![Account overview](docs/screenshots/account.webp)                | ![Wishlist](docs/screenshots/wishlist.webp) |
| ![Bookshelf with a reading goal](docs/screenshots/bookshelf.webp) |                                             |

</details>

<details>
<summary>Mobile</summary>

<img src="docs/screenshots/mobile-homepage.webp" alt="Homepage on mobile" width="32%"> <img src="docs/screenshots/mobile-catalog.webp" alt="Catalog on mobile" width="32%"> <img src="docs/screenshots/mobile-book-details.webp" alt="Book details on mobile" width="32%">

</details>

## Development

Requires Node.js 24, pnpm 12, PostgreSQL 17 with pgvector, and Redis. After the one-time [setup and data seeding](docs/DEVELOPMENT.md), `pnpm dev` starts the web app, API and worker.

## Demo login

Because of German data protection rules (Datenschutz), registration and personal logins were removed so that the site doesn't collect visitors' data. Only the demo account can sign in: `demo@shelfwise.example` / `ShelfwiseDemo!2027`. Every sign-in gets its own private copy, deleted on sign-out or after 24 hours without activity.

## Attribution

Book data and covers come from [Open Library](https://openlibrary.org); other sources are credited in [data sources](docs/DATA_SOURCES.md). This is a portfolio project: payments and deliveries are simulated, and prices and stock are generated.
