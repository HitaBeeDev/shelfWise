# Shelfwise

Shelfwise is a bilingual (EN/DE) bookshop, built as a portfolio project, whose catalog grows from Open Library on demand. It has hybrid vector and full-text search. A Next.js frontend and a NestJS API share one typed contract, with transactional checkout and a background worker.

**[Live demo →](https://shelfwise-project.netlify.app)**

Registration is deliberately left out, with GDPR (DSGVO) in mind. _Explore the demo_ opens a private demo account, deleted on sign-out or after 24 hours idle.

![Shelfwise homepage](.github/screenshots/homepage.webp)

## Architecture

```mermaid
flowchart TB
    B[Browser] -->|HTML| W[Next.js]
    B <-->|REST · WebSocket| A[NestJS API]
    W <-->|reads · revalidation| A
    A --> PG[(PostgreSQL)]
    A <--> R[(Redis)]
    R <-->|BullMQ| K[Worker]
    K --> PG
    A -->|rate-limited| OL[Open Library]
    A <-->|intents · webhooks| S[Stripe]
    K -->|capture · email| X[Stripe · Resend/SMTP]
```

- The live demo runs the website alone, to cost nothing: its [own API](apps/web/src/mocks/browser.ts) answers in the visitor's browser from an [exported catalog](scripts/export-demo-catalog.ts) of 724 books, with simpler search. The full stack below runs locally.
- Synchronous in the API: search, cart, orders, authorisation, stock reservation, webhooks. Queued for the worker: captures, email, embeddings, sweeps.
- PostgreSQL is the source of truth. Redis holds queues, sessions, rate limits and cache.

## Technical Highlights

### Search & Data

| Component       | Implementation                                                                                                                                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Retrieval       | Up to ten ranked lists · pgvector · weighted `tsvector` · trigram titles · authors · series · shared SQL filters                                                                                                 |
| Fusion          | [Reciprocal Rank Fusion](apps/api/src/modules/search/rank-fusion.ts), k = 60 · ranks only, no score calibration                                                                                                  |
| Query parsing   | [Deterministic EN/DE parser](apps/api/src/modules/search/parse-query.ts) · genre and price → hard constraints · only the rest is embedded                                                                        |
| Relevance floor | Vector list kept with [supporting evidence](apps/api/src/modules/search/relevance-floor.ts) (keyword, filter, author) · otherwise only if nearest distance ≤ 0.54                                                |
| Zero results    | Spelling correction → "did you mean" · popular books within every hard constraint                                                                                                                                |
| Embeddings      | Quantized multilingual MiniLM · ONNX · 384 dimensions · [content hash + model key](apps/api/src/embeddings/embedding.jobs.ts) → re-embed · new candidates inline, browsed books queued                           |
| Ingestion       | [Edition validation](apps/api/src/modules/open-library/normalize) → dedup by ISBN, work, author · [unique conflict → retry on winner](apps/api/src/modules/open-library/live-catalog/live-book-store.service.ts) |
| Upstream        | [Lua rate limiter](apps/api/src/modules/open-library/client/acquire-slot-script.ts) across instances · request coalescing · stale-while-revalidate · shared 429 cool-down                                        |

### Transactions & Consistency

| Component   | Implementation                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inventory   | Authorise → [lock rows in ID order](apps/api/src/modules/payments/authorized-payment.handler.ts) → reserve all or nothing → capture                                      |
| Concurrency | Integration test: 10 parallel orders · 3 copies → exactly 3 reservations                                                                                                 |
| Webhooks    | At-least-once delivery · [event ID + effects in one transaction](apps/api/src/modules/payments/payment-events.service.ts) · duplicate → PK conflict · failure → rollback |
| Capture     | Idempotency keys · exponential backoff · per-order job IDs · [sweep](apps/api/src/modules/payments/capture-requeue.service.ts) re-queues lost jobs                       |

### API & Authentication

| Component | Implementation                                                                                                                                                                                            |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contract  | [131 endpoints](packages/shared/src/contract.ts) · Zod request and response schemas · six access levels                                                                                                   |
| Derived   | [Auth guard](apps/api/src/modules/auth/contract-auth.guard.ts) · rate-limit tiers · typed client · response validation · MSW mocks · [conformance spec](apps/api/src/common/contract-conformance.spec.ts) |
| Tokens    | Access token in memory · refresh token in httpOnly cookie                                                                                                                                                 |
| Rotation  | [Lua compare-and-swap](apps/api/src/modules/auth/session-rotation.ts) · reuse → session revoked · [Web Locks](apps/web/src/lib/auth/refresh/run-exclusive.ts) serialise tabs                              |

### Frontend Engineering

| Component       | Implementation                                                                                                                                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rendering       | Cache Components · async Server Components · uncached book pages → static shell → tag cache                                                                                                                            |
| Invalidation    | API write → [same tags](apps/api/src/cache/cache-invalidation.service.ts) cleared in Redis and Next.js                                                                                                                 |
| Streaming       | [Per-section](apps/web/src/components/shop/home/StreamedSection.tsx) Suspense boundary · error boundary per section                                                                                                    |
| State           | TanStack Query: server state · Zustand: client and UI state                                                                                                                                                            |
| Cart            | Optimistic update → [one mutation scope](apps/web/src/lib/queries/cart/use-cart-mutation.ts) (serialised) → reconcile when queue empties · error → refetch                                                             |
| i18n            | [Proxy](apps/web/src/proxy.ts): `/` English, `/de` German · [typed messages](apps/web/src/i18n/messages/de.ts) → missing key fails compilation                                                                         |
| Live admin feed | [Post-commit publish](apps/api/src/modules/events/order-transactions.ts) → Redis → Socket.IO · [client](apps/web/src/lib/use-order-feed/connect-order-feed.ts): jittered backoff · fresh token · missed-order catch-up |
| Motion          | View Transitions (cover morph, page fade) · disabled under `prefers-reduced-motion`                                                                                                                                    |

## Tech Stack

| Area            | Technologies                                                      |
| --------------- | ----------------------------------------------------------------- |
| Frontend        | Next.js 16, React 19, Tailwind CSS 4, TanStack Query 5, Zustand 5 |
| Backend         | NestJS 12, Zod 4, OpenAPI, Pino                                   |
| Database        | PostgreSQL 17, Prisma 7                                           |
| Search and ML   | pgvector, `pg_trgm`, Transformers.js 4, multilingual MiniLM       |
| Jobs, real time | Redis, BullMQ 6, Socket.IO 4                                      |
| Auth, payments  | JWT (jose), Argon2id, Stripe (test mode), demo gateway            |
| Testing         | Vitest, Supertest, Playwright, axe-core, MSW                      |
| Tooling         | TypeScript 6, Turborepo, pnpm 12, ESLint 10, Husky                |
| Configured for  | Netlify (live demo), Render (API), Neon, Upstash, Sentry          |

## Engineering Decisions

| Decision                          | Benefit                                 | Trade-off                                         |
| --------------------------------- | --------------------------------------- | ------------------------------------------------- |
| Exact vector scan, no HNSW        | Filters apply before distance           | Linear cost: 4.6 ms p50 at 3,062 editions (local) |
| Vectors and full text in Postgres | One query for filters, stock, rank      | Ranking split across SQL and TypeScript           |
| Local inference                   | No per-query cost or network hop        | Weak on tone · 504 MiB peak (local Linux VM)      |
| Authorise → reserve → capture     | Lost last copy is never charged         | Capture fails separately → retries, sweep         |
| ID-ordered row locks              | Fewer lock-order deadlocks              | Other deadlocks remain possible                   |
| Access token in memory            | Not readable from storage               | No user data in server rendering                  |
| Redis fails open, sessions closed | Catalog, search, cart, ordering stay up | No rate limits · sign-in 503 · captures wait      |
| Separate worker                   | Slow jobs never block requests          | Extra service · in the API process on Render      |

## Quality & Performance

Local measurements from November–December 2026, except the Lighthouse rows, which are from PageSpeed Insights on the live site (15 December 2026).

| Metric                | Result                                                                         |
| --------------------- | ------------------------------------------------------------------------------ |
| API unit tests        | 1,193                                                                          |
| API integration tests | 469 (real PostgreSQL and Redis)                                                |
| Web tests             | 407                                                                            |
| Data pipeline tests   | 145                                                                            |
| API coverage          | 91% lines · 79% branches (unit + integration)                                  |
| Search relevance      | nDCG@10: hybrid **0.692** · vector 0.593 · keyword 0.553 (45 labelled queries) |
| Ranking latency       | 7.1 ms p50 · 13.9 ms p95 (374 books, uncached, no HTTP)                        |
| End-to-end search     | 0.8–5.3 s when waiting on Open Library · 3–4 ms on repeat                      |
| Response cache        | Hit 0.5–0.7 ms p50 · miss 1.3–5.6 ms (over HTTP)                               |
| Lighthouse desktop    | Performance 89 · Accessibility 96 · Best Practices 96 · SEO 100 · LCP 0.8 s    |
| Lighthouse mobile     | Performance 81 · Accessibility 96 · Best Practices 96 · SEO 100 · LCP 3.2 s    |
| Accessibility         | axe, WCAG 2.2 A/AA rules · 5 flows · light and dark · automated only           |

**Known limitations:** no CI · integration tests share one database (occasionally flaky in parallel) · first Open Library searches take 1–6 s · mood queries without matching words rank poorly.

## Screenshots

|                                                                   |                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------ |
| ![Catalog with filters](.github/screenshots/catalog.webp)         | ![Book details](.github/screenshots/book-details.webp) |
| ![Checkout](.github/screenshots/checkout.webp)                    | ![Account](.github/screenshots/account.webp)           |
| ![Bookshelf and reading goal](.github/screenshots/bookshelf.webp) | ![Dark mode](.github/screenshots/dark-mode.webp)       |

## Development

Node.js 24 · pnpm 12 · PostgreSQL 17 with pgvector (port 5433) · Redis. The scripts assume macOS and Homebrew.

```bash
pnpm install && node scripts/setup-env.mjs && pnpm db:setup
pnpm exec turbo run build --filter=@shelfwise/api
OPEN_LIBRARY_CONTACT_EMAIL="<your email>" pnpm fetch:sources && pnpm normalize
pnpm --filter @shelfwise/api model:download && pnpm --filter @shelfwise/api db:deploy
pnpm --filter @shelfwise/api db:seed && pnpm collections:sync
pnpm dev   # web :3000 · API :4000 · worker
```

## Attribution

Book data and covers: [Open Library](https://openlibrary.org). Awards: Wikidata (CC0). Author photos: Wikimedia Commons, credited per photo. Payments and deliveries are simulated, and prices and stock are generated.
