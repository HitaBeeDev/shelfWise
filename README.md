# Shelfwise

Shelfwise is an online bookshop for English and German books. Its catalog isn't a fixed dataset: pages and searches query Open Library live, and the books a shopper sees are validated, deduplicated and saved as sellable products.

Most of the engineering follows from that. Search has to rank books that entered the database moments earlier, an upstream API limited to three requests per second has to sit behind a responsive shop, and checkout must never charge for a copy that has just sold out.

## Engineering Highlights

### Hybrid search in PostgreSQL

Queries such as _"ein spannender Krimi unter 12 Euro"_ are parsed into hard filters (price, language, pages, author) and free text. Up to ten ranked lists, including pgvector similarity, weighted full text, trigram titles and misspelt author names, run on the same filters and are merged with [Reciprocal Rank Fusion](apps/api/src/modules/search/rank-fusion.ts). A final guard re-checks every result against the filters.

Embeddings come from a quantized multilingual MiniLM model running inside the API, so queries aren't sent to an embedding provider. There is deliberately no vector index: an approximate index filters after finding neighbours, which can leave strict queries nearly empty. An exact scan takes 4.6 ms at 3,062 editions.

| 45 labelled queries | Recall@10 |   MRR@10 |  nDCG@10 |
| ------------------- | --------: | -------: | -------: |
| Keyword only        |      0.55 |     0.66 |     0.55 |
| Vector only         |      0.59 |     0.71 |     0.59 |
| **Hybrid**          |  **0.71** | **0.79** | **0.69** |

Measured on a seed catalog of 387 editions, with no filter violations. [Method, latency and failure cases](docs/SEARCH.md)

### A catalog that grows on demand

- **Ingestion:** each result must pass [edition checks](apps/api/src/modules/open-library/normalize) for ISBN-13, language, print format, page count and its own cover. Missing facts are never guessed. Editions are unique by ISBN and grouped under a work; concurrent inserts of a shared author or work are retried on unique-key conflicts.
- **Rate limiting:** a [Redis Lua script](apps/api/src/modules/open-library/client/acquire-slot-script.ts) books request slots for all API instances, using Redis's clock. A request that would wait more than 3 seconds isn't sent.
- **Resilience:** answers are cached stale-while-revalidate, with one background refresh per key. A timeout starts a shared cool-down, renewed by a background probe, while the shop serves the books it already has.
- **Embedding:** search candidates are embedded within the request so they can be ranked immediately. Browsed books go to a queue, and a content hash skips unchanged text.

### Checkout without overselling

Cards are authorised first and captured only once stock is reserved, so whoever loses the race for the last copy is never charged.

- The [payment handler](apps/api/src/modules/payments/authorized-payment.handler.ts) locks product rows in a fixed order to avoid deadlocks, then reserves every line or none. An integration test authorises 10 orders at once for 3 copies; exactly 3 succeed.
- Each [webhook event ID](apps/api/src/modules/payments/payment-events.service.ts) is inserted in the same transaction as its work. Duplicates do nothing, and a failure rolls back both so the retry starts clean.
- Capture is a queued job with an idempotency key and eight attempts. One sweep re-queues captures that never reached Redis; another flags orders still uncaptured after 24 hours.
- Stripe and the built-in demo provider share one gateway interface and the same event handlers. [Payment design](docs/PAYMENTS.md)

### Sessions and authorization

Access tokens last 15 minutes and stay in browser memory. Refresh tokens are httpOnly cookies, rotated atomically in Redis; [reusing an old one](apps/api/src/modules/auth/session-rotation.ts) after a 30-second grace period revokes the session. The web client uses the Web Locks API so that parallel tabs don't trigger that check by accident.

Authorization is declared per endpoint in the shared contract and enforced by [one global guard](apps/api/src/modules/auth/contract-auth.guard.ts), rather than by a decorator on each route.

### Background work and live updates

A separate worker process handles captures, email, stock alerts and embeddings through BullMQ. Deterministic job IDs prevent duplicate emails. Order changes are published only after their transaction commits, then reach the admin dashboard through Redis and Socket.IO. On reconnect, the client fetches the orders it missed.

If Redis fails, browsing, search, cart and order creation continue from PostgreSQL. Sign-in fails closed, and captures that couldn't be queued are picked up by a sweep once Redis is back. [Failure behaviour](docs/DEPLOYMENT.md#redis-down-what-still-works)

## Architecture

```mermaid
flowchart LR
    Browser --> Web["Next.js web"]
    Browser <-->|REST, WebSocket| API["NestJS API"]
    Web -->|server reads| API
    API -->|revalidate tags| Web
    API --> PG[("PostgreSQL<br/>+ pgvector")]
    API <-->|cache, sessions, jobs| Redis[(Redis)]
    Redis <-->|jobs, events| Worker["BullMQ worker"]
    Worker --> PG
    API --> OL["Open Library"]
    API --> Pay["Stripe or demo provider"]
    Worker --> Pay
    Worker --> Mail["Email"]
```

```text
apps/
  web/               Next.js shop and admin, English and German
  api/
    src/modules/     search, open-library, orders, payments, auth, ...
    src/queues/      queue definitions and scheduled sweeps
    src/worker.ts    worker entry point
    prisma/          schema, migrations, seed
packages/
  shared/            Zod schemas, API contract, domain rules
  config/            TypeScript, ESLint and Prettier presets
scripts/             seed pipeline and local setup
search-eval/         labelled queries and recorded results
```

- **Contract:** [`packages/shared`](packages/shared/src/contract.ts) defines 138 endpoints with their schemas and access levels. The API uses it for authorization and rate limits; the web app uses it to build requests and validate responses.
- **Processes:** the API and worker share modules but start separately. The API only adds jobs; the worker runs them and has no HTTP server.
- **Data:** PostgreSQL is the source of truth. Redis holds sessions, queues and caches. Raw SQL migrations add what Prisma can't express: a generated `tsvector` column and `CHECK` constraints on stock, prices and cart ownership.

## Tech Stack & Engineering Decisions

| Layer         | Technologies                           | Purpose and rationale                                                                                   |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Web           | Next.js 16, React 19, Tailwind CSS 4   | Catalog pages are rendered on the server and cached by tag, and API writes invalidate the matching tags |
| Client state  | TanStack Query, Zustand                | The cart updates optimistically; its requests run in order and then reconcile with the server           |
| API           | NestJS 12, Zod 4                       | Modules are shared by two processes; one set of schemas covers validation, types and API docs           |
| Data          | PostgreSQL 17, pgvector, Prisma 7      | Filters, full text and vectors run in one database, with no separate search engine to keep in sync      |
| Async         | Redis, BullMQ, Socket.IO               | Retries payment and email work outside requests, and carries worker events to connected admins          |
| Embeddings    | Transformers.js, multilingual MiniLM   | One local model matches English and German text, with no per-query cost                                 |
| Payments      | Stripe test mode, demo provider        | Manual capture allows stock to be reserved first; the demo provider needs no account                    |
| Monorepo      | pnpm workspaces, Turborepo, TypeScript | Contract changes are type-checked across both apps                                                      |
| Hosting setup | Vercel, Render, Neon, Upstash          | Configured for free tiers; worker polling is tuned to Upstash's command quota                           |

The reasoning and rejected alternatives are in the [decision records](docs/DECISIONS.md).

## Testing & Code Quality

| Suite           |              Tests | Scope                                                                                        |
| --------------- | -----------------: | -------------------------------------------------------------------------------------------- |
| API unit        |              1,202 | Ranking, query parsing, payment rules, rate limiting                                         |
| API integration |                483 | Supertest against real PostgreSQL, Redis and SMTP, including concurrency and outages         |
| Web             |                413 | Cart, token refresh across tabs, forms, live-feed reconnection                               |
| Seed pipeline   |                145 | Normalization, deduplication, eval labels                                                    |
| Accessibility   | 5 flows × 2 themes | Playwright and axe against WCAG 2.2 A and AA: home, catalog, search, book, cart and checkout |

The API suites together cover 91% of lines and 79% of branches in `apps/api/src` (13 December 2026). Beyond the accessibility flows there is no browser end-to-end suite. Integration files run in parallel against one database, so a full run occasionally fails a test that passes on its own.

TypeScript is strict with `noUncheckedIndexedAccess`, and ESLint is type-aware with zero warnings allowed. Pre-commit hooks lint and format staged files. `pnpm search:eval` fails if hybrid ranking stops beating either half or breaks a filter. These checks run locally; there is no CI workflow yet.

## Performance

| Lighthouse     | Desktop | Mobile |
| -------------- | ------: | -----: |
| Performance    |      99 |     87 |
| Accessibility  |      96 |     96 |
| Best Practices |      96 |     96 |
| SEO            |     100 |    100 |

Homepage (`/`), 12 December 2026: median of five Lighthouse 13.8 runs against a local production build on an Apple M6 Mac.

<details>
<summary>Lighthouse reports</summary>

![Lighthouse desktop report](docs/performance/lighthouse-desktop.webp)

![Lighthouse mobile report](docs/performance/lighthouse-mobile.webp)

</details>

- **Rendering:** pages stream behind sized skeletons, and catalog reads use Next.js Cache Components with tag invalidation from the API.
- **Assets:** covers are served through `next/image` with explicit sizes and priority for the first row; fonts are self-hosted.
- **API:** a Redis cache hit takes 0.5–0.7 ms at p50, against 1.3–5.6 ms for a miss ([local benchmark](docs/PERFORMANCE.md)).
- **Search:** ranking takes 7.1 ms at p50 over 374 stored books. A first search that has to wait for Open Library took 0.8–5.3 s in recorded runs; repeats took 3–4 ms.

## Screenshots

|                                                                   |                                                             |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Shelfwise homepage](docs/screenshots/homepage.webp)             | ![Book catalog with filters](docs/screenshots/catalog.webp) |
| ![Book details page](docs/screenshots/book-details.webp)          | ![First step of checkout](docs/screenshots/checkout.webp)   |
| ![Bookshelf with a reading goal](docs/screenshots/bookshelf.webp) | ![Catalog in dark mode](docs/screenshots/dark-mode.webp)    |

<details>
<summary>Account, wishlist and mobile</summary>

|                                                    |                                             |
| -------------------------------------------------- | ------------------------------------------- |
| ![Account overview](docs/screenshots/account.webp) | ![Wishlist](docs/screenshots/wishlist.webp) |

<img src="docs/screenshots/mobile-homepage.webp" alt="Homepage on mobile" width="32%"> <img src="docs/screenshots/mobile-catalog.webp" alt="Catalog on mobile" width="32%"> <img src="docs/screenshots/mobile-book-details.webp" alt="Book details on mobile" width="32%">

</details>

## Getting Started

Requires macOS with Homebrew, Node.js 24 and pnpm 12.15.0.

**1. Start PostgreSQL (port 5433), Redis and Mailpit**

```bash
brew install postgresql@17 pgvector redis mailpit
sed -i '' 's/^#\{0,1\}port = [0-9]*/port = 5433/' "$(brew --prefix)/var/postgresql@17/postgresql.conf"
brew services start postgresql@17
brew services start redis
brew services start mailpit
```

**2. Install, then create the env files and database**

```bash
git clone https://github.com/HitaBeeDev/book-shop.git shelfwise
cd shelfwise
pnpm install
node scripts/setup-env.mjs
pnpm db:setup
pnpm exec turbo run build --filter=@shelfwise/api
```

**3. Load books and demo data.** Open Library asks for a contact address, so use a real one; placeholders are rejected.

```bash
OPEN_LIBRARY_CONTACT_EMAIL="<your email>" pnpm fetch:sources
pnpm normalize
pnpm --filter @shelfwise/api model:download
pnpm --filter @shelfwise/api db:deploy
pnpm --filter @shelfwise/api db:seed
```

**4. Run the web app, API and worker**

```bash
pnpm dev
```

Open http://localhost:3000 and sign in with `demo@shelfwise.example` / `ShelfwiseDemo!2027`. Each sign-in creates a private copy of the demo account, deleted on sign-out or after 24 hours of inactivity.

The generated env files work without third-party accounts. Optional settings are described in [`apps/api/.env.example`](apps/api/.env.example) and [`apps/web/.env.example`](apps/web/.env.example); for card payments, see the [Stripe guide](docs/STRIPE.md).

**Checks**

```bash
pnpm lint && pnpm type-check
pnpm test                                # API and web
pnpm test:e2e                            # API integration; needs the services above
pnpm test:scripts                        # seed pipeline
pnpm --filter @shelfwise/web test:a11y   # needs pnpm dev and Playwright's Chromium
```

## Limitations & Attribution

- **Simulated commerce:** payments are test-only, deliveries are simulated, and prices and stock are generated from each ISBN.
- **Search recall:** semantic ranking only sees books already stored or returned by Open Library's keyword search. "Books like X" gave mostly good results for 6 of 10 test titles.
- **Evaluation:** the labels are one person's judgements on a small seed. Refreshing the seed from Open Library can change its books, so the labels then need another review.
- **Deployment:** `render.yaml` defines the API but not the worker, which needs its own service. In an early Linux test with the model loaded, the API peaked at 504 MiB against the free tier's 512 MiB limit.
- **Catalog coverage:** Open Library has far fewer German editions than English ones, and results depend on its availability and data quality.

Book data and covers come from [Open Library](https://openlibrary.org). See [data sources and attribution](docs/DATA_SOURCES.md) for awards, author portraits and photography.
