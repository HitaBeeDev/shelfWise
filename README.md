# Shelfwise — Full-Stack E-Commerce Checklist

## What it does

- An online bookshop (English and German books), plus an admin panel to run it
- **★ Smart search:** a customer types _"a cozy mystery set in winter under €15"_ or _"ein spannender Krimi unter 12 Euro"_ and gets real, in-stock books from the database, not invented ones
- **★ "Books like X":** _"something like The Hobbit but for adults"_ uses the stored embedding of the book itself as the query
- Catalog with genres, filters (price, format, language, length, author), sorting, book pages with "other formats", reviews
- Cart (guest + signed-in, merged on login), checkout with Stripe (test mode), order history
- Sign-in with email + password (JWT) or Google (OAuth2)
- Background jobs: order confirmation emails, low-stock alerts, book embedding generation
- Admin panel: books, inventory, orders, customers, and a **live order feed** over WebSockets
- Later (v2): a shopping assistant chat that is **grounded in the shop**: it calls the shop's own API to search books and check order status, and does not chat freely

Shelfwise is a portfolio centerpiece, not a CRUD demo. The engineering core is **hybrid smart search (pgvector + full-text + hard filters)** and **correct money/stock handling (authorise → reserve stock → capture, idempotent webhooks, no overselling, never charging for a book that isn't there)**. Everything else stays deliberately boring and solid.

---

## Stack

| Layer            | Technology                                                                |
| ---------------- | ------------------------------------------------------------------------- |
| Monorepo         | Turborepo + pnpm workspaces                                               |
| Frontend         | Next.js (App Router) + React + TypeScript (strict)                        |
| Styling          | Tailwind CSS v4 (utilities in components; tokens only in `globals.css`)   |
| Mock API         | MSW (Mock Service Worker): the frontend is built against it first         |
| Server state     | TanStack Query                                                            |
| Client state     | Zustand (cart only)                                                       |
| Forms            | React Hook Form + Zod (schemas shared with the API)                       |
| Backend          | NestJS + TypeScript, REST, auto-generated Swagger (OpenAPI) docs          |
| Database         | PostgreSQL + Prisma (migrations + seed script) + **pgvector** extension   |
| Cache / sessions | Redis                                                                     |
| Jobs             | BullMQ (emails, stock alerts, embeddings)                                 |
| Auth             | JWT (access + rotating refresh) + Google OAuth2                           |
| Payments         | Stripe test mode + webhooks, `capture_method: manual` (authorise, then capture) |
| Realtime         | WebSockets (NestJS gateway, Socket.IO + Redis adapter; worker emits via `@socket.io/redis-emitter`) |
| Embeddings       | Local model via transformers.js (`paraphrase-multilingual-MiniLM-L12-v2`, 384 dims, English + German): free, no API key, bundled in the Docker image. **Required, not optional**: the catalog itself is bilingual |
| Book data        | Open Library (catalog + covers) · Google Books API (missing descriptions) |
| Image storage    | Open Library covers (displayed by cover ID) · Cloudinary (free tier) for covers uploaded in the admin panel |
| Email            | Resend (free tier) in prod · Mailpit in Docker locally                    |
| Testing          | Vitest + React Testing Library (unit) · Playwright (E2E)                  |
| Lint / format    | ESLint + Prettier (+ Tailwind class sorting)                              |
| Local env        | Docker + Docker Compose (Postgres+pgvector, Redis, Mailpit)               |
| CI/CD            | GitHub Actions                                                            |
| Monitoring       | Sentry (frontend + backend)                                               |
| Hosting          | Vercel (web) · Neon (Postgres) · Upstash (Redis) · Render or Railway (API) |

## Folder structure

```
shelfwise/
  apps/
    web/                  — Next.js: shop + admin (route groups)
      src/app/
        (shop)/           — home, catalog, book page, author page, cart, checkout, account
        admin/            — dashboard, books, orders, customers, live feed
        globals.css       — CSS variable tokens + bare reset ONLY
      src/components/     — one component per file; ui/, shop/, admin/
      src/lib/            — api client, query keys, cn()
      src/mocks/          — MSW handlers, fixtures, mock socket emitter (dev + tests)
      src/stores/         — cartStore.ts (Zustand)
    api/                  — NestJS
      src/modules/        — auth, users, products, authors, genres, search, cart,
                            orders, payments, inventory, reviews, admin, events
      src/jobs/           — BullMQ processors (email, stock, embeddings)
      src/common/         — guards, interceptors, filters, pipes
      prisma/             — schema.prisma, migrations/, seed.ts
  packages/
    shared/               — Zod schemas + inferred types used by web AND api (built with tsup as ESM + CJS)
    config/               — shared tsconfig, eslint, prettier configs
  scripts/                — fetch-sources.ts, normalize.ts (seed data pipeline)
  e2e/                    — Playwright tests
  docker-compose.yml
  turbo.json
  pnpm-workspace.yaml
```

A **product is one edition** (one ISBN). The code keeps the generic e-commerce name `Product`; the UI says "book".

## Legend

- `[ ]` todo · `[x]` done · `[~]` partial · `[-]` skipped / not applicable
- Priority: 🔴 Must Have · 🟡 Important · 🟢 Nice to Have
- `★` = core engineering: the parts you explain in an interview
- Gates: `GATE 1 · ALPHA` = the core loop works locally end to end · `GATE 2 · BETA` = deployed, tested, safe to show · `GATE 3 · LAUNCH` = polished portfolio piece

---

## Build Order

Work top to bottom. **Frontend first, then backend.** The whole shop and admin panel are built and clickable on mock data (Phase 2), then the backend is built to the same contract, then the two are connected (Phase 18).

The cost of this order: every screen gets a second pass when real data arrives. The shared Zod contract in Phase 2 keeps that pass small, so define the contract carefully before building screens.

**Frontend (on mock data)**

1. Phase 0 — Decisions & Data Sources
2. Phase 1 — Monorepo, App Scaffolding & Tooling
3. Phase 2 — API Contract & Mock Data
4. Phase 3 — Frontend Foundation & Design System
5. Phase 4 — Shop UI
6. Phase 5 — Admin Panel UI + Live Order Feed UI

**Backend**

7. Phase 6 — Local Infrastructure (Docker)
8. Phase 7 — Data Model & Migrations
9. Phase 8 — Seed Data Pipeline
10. Phase 9 — API Foundation (NestJS)
11. Phase 10 — Auth (JWT + Google)
12. Phase 11 — Catalog API
13. Phase 12 — ★ Smart Search (pgvector)
14. Phase 13 — Cart
15. Phase 14 — ★ Checkout, Stripe & Orders
16. Phase 15 — Background Jobs (BullMQ)
17. Phase 16 — Redis Caching & Rate Limiting
18. Phase 17 — ★ Realtime Gateway (WebSockets)

**Connect, harden, ship**

19. Phase 18 — Connect Frontend to the Real API
20. Phase 19 — Testing
21. Phase 20 — Security & Observability
22. Phase 21 — CI/CD & Deployment
23. Phase 22 — Performance, SEO & Accessibility
24. Phase 23 — Documentation (portfolio-facing)
25. Phase 24 — v2: Grounded Shopping Assistant
26. Deferred / What NOT to add

Phases 15–16 are Beta work. To reach Alpha sooner, do Phase 18 right after Phase 14 and come back to them.

---

# PHASE 0 — Decisions & Data Sources

> `GATE 1 · ALPHA`

### 0.1 Product decisions

Recorded in `docs/DECISIONS.md`.

- [x] Shop niche decided: **a bookshop for English and German books**. Books carry rich text (descriptions, subjects, authors), so smart search has real material to work with, and the name Shelfwise fits 🔴
- [x] Currency fixed to **EUR**; all money stored as **integer cents** (`priceCents`), never floats 🔴
- [x] One Next.js app with `(shop)` and `admin` route groups, not two apps (one deploy, shared UI; the admin is protected by role) 🔴
- [x] ★ **Shop language decided: English UI, English + German search.** The catalog holds books in both languages, so these three must agree: 🔴
  - embedding model: `paraphrase-multilingual-MiniLM-L12-v2` (384 dims). Required, because both the books and the queries are bilingual ("ein spannender Krimi unter 12 Euro")
  - full-text config for the `tsvector`: `'simple'`, so English and German words both match
  - `parseQuery()` keyword lists in both languages (under / unter, by / von, in German / auf Deutsch, mystery / Krimi, paperback / Taschenbuch, …)
- [x] ★ **One product = one edition (one ISBN).** Paperback and hardcover are separate products grouped under a `Work`, so a book page can show "other formats". This removes the need for a product-variants model 🔴
- [x] German book-market rules adopted: 🔴
  - **Buchpreisbindung**: new books have fixed prices by law, so **no discounts on new books** anywhere in the shop (no sale prices, no discount codes that apply to them). Explained in the README
  - **7% VAT on books** (not 19%): prices shown **"inkl. 7% MwSt."**
  - Impressum + Datenschutz pages, a demo-shop banner (see 4.6)
- [x] Scope written down: what v1 is and what is v2 (see Deferred) 🔴

### 0.2 ★ Free data sources (check terms before use)

| Source | What it gives | Use for | Terms note |
| --- | --- | --- | --- |
| **Open Library** Search API + monthly data dumps | Titles, authors, subjects, publishers, page counts, ISBNs, languages, publish years, work/edition grouping. **No prices, patchy descriptions** | The main catalog | Open Library asks developers **not to bulk-download through the APIs**; use the free monthly dumps for anything large. A few dozen search calls per subject (e.g. 20 subjects × 50 books) is fine; thousands of calls is not. Send a `User-Agent` with a contact email |
| **Open Library Covers API** | Cover images | Book covers on every card and page | Request covers **by cover ID or Open Library ID**. Requests by other identifiers (ISBN, etc.) are rate-limited and return **403** when exceeded. Meant for displaying covers on public sites; link back to Open Library |
| **Google Books API** | Descriptions (and sometimes page counts, categories) | Filling missing descriptions: smart search needs them | ~1,000 requests/day free. **Check their terms on how long their data may be stored**, and record the answer in `docs/DATA_SOURCES.md` |
| **Faker.js** (`@faker-js/faker`) | Customers, addresses, orders | Realistic order history for the admin dashboard. **Not review text**: Faker writes nonsense sentences | MIT |
| **Unsplash / Pexels** | Lifestyle photos (shelves, reading corners) | Hero images, genre tiles | Free license; credit photographers |

- [ ] Pick final sources and record them in `docs/DATA_SOURCES.md` with terms + attribution text 🔴
- [ ] Attribution and a link back to Open Library visible in the footer (and Google Books, if their terms ask for it) 🔴
- [ ] Target catalog size: **300–1,000 editions**, roughly 20 subjects × up to 50 books, English and German mixed. Enough for search to be interesting, small enough for free tiers and for Open Library's API etiquette 🟡
- [ ] Every book ends up with: title, ≥1 author, description, genre, subjects (tags), ISBN, format, pages, language, published year, publisher, price (EUR cents), stock, cover (or a generated fallback cover, see 3.2) 🔴

---

# PHASE 1 — Monorepo, App Scaffolding & Tooling

> `GATE 1 · ALPHA`

### 1.1 Repository

- [ ] `git init`, `.gitignore` (node_modules, .env*, dist, .next, .turbo, coverage, playwright-report, data/raw) 🔴
- [ ] pnpm workspaces: `apps/*`, `packages/*`; `packageManager` pinned in root `package.json` 🔴
- [ ] Turborepo `turbo.json` pipelines: `dev`, `build`, `lint`, `type-check`, `test`, `test:e2e`, with correct `dependsOn` and `outputs` 🔴
- [ ] `.nvmrc` / `engines` pinning the Node version 🟡
- [ ] `.env.example` per app, with every variable documented; real `.env` never committed 🔴

### 1.2 Scaffold the apps

- [ ] `apps/web`: `create-next-app` (TypeScript, App Router, `src/` dir, Tailwind v4, `@/` alias), default boilerplate removed, `globals.css` reduced to tokens + reset 🔴
- [ ] `apps/api`: `nest new` skeleton that boots and answers `GET /` (real foundation work is Phase 9) 🔴
- [ ] `packages/shared` + `packages/config` created as empty workspace packages with `package.json` + `tsconfig` 🔴
- [ ] `pnpm dev` from the root starts web + api together through Turborepo 🔴
- [ ] Both apps depend on `@shelfwise/shared` via `workspace:*` 🔴

### 1.3 TypeScript & shared config

- [ ] `packages/config`: base `tsconfig` (`strict`, `noUncheckedIndexedAccess`) extended by every package. **Not** `exactOptionalPropertyTypes`: it clashes constantly with Prisma and Zod types 🔴
- [ ] `packages/shared`: Zod schemas (book/product, work, author, cart, address, checkout, search query, auth) + `z.infer` types, built and consumed by both apps 🔴
- [ ] `packages/shared` built with **tsup to both ESM and CJS** (`exports` map with `import` + `require`). NestJS compiles to CommonJS and Next.js is ESM; one format breaks one of the apps. Verify with an import from each app on day one 🔴
- [ ] No duplicated types between web and api. If a shape crosses the wire, it lives in `shared` 🔴

### 1.4 Lint, format, hooks

- [ ] ESLint flat config shared from `packages/config` (TypeScript, React, Next, import order) 🔴
- [ ] Prettier + `prettier-plugin-tailwindcss` 🔴
- [ ] Husky + lint-staged (lint + format staged files) 🟡
- [ ] commitlint (Conventional Commits) 🟢

### 1.5 ★ The styling rule (enforced, not hoped for)

- [ ] **Every style lives in the component's own file** as Tailwind classes (or a `<style>` block / inline style when Tailwind can't express it). `globals.css` holds **only** CSS variable tokens + bare resets (`html`, `body`, `*`) 🔴
- [ ] No `@keyframes`, utility classes, or component styles in `globals.css`; animations are Tailwind animation tokens or Framer Motion inside the component 🔴
- [ ] `cn()` helper (`clsx` + `tailwind-merge`) in `apps/web/src/lib/utils.ts` 🔴
- [ ] CI script `check:styles` fails if `globals.css` contains anything besides tokens and resets 🟡

---

# PHASE 2 — API Contract & Mock Data (unblocks the frontend)

> `GATE 1 · ALPHA`: the frontend is built first, so it needs a fake backend that behaves like the real one.

### 2.1 The contract

- [ ] Every request/response shape written as a Zod schema in `packages/shared` **before** any screen is built (book, book list + filters, work with its editions, author, genre, search result with `interpreted`, cart, checkout, order, user, admin KPIs, socket events) 🔴
- [ ] `docs/API_CONTRACT.md`: one line per endpoint (method, path, request schema, response schema, auth). The backend phases implement exactly this list 🔴
- [ ] Error shape `{ statusCode, error, message, details?, requestId }` fixed now so the UI's error handling is written once 🔴
- [ ] Money as integer cents (gross, VAT included) and the pagination shape fixed now (see 0.1) 🔴

### 2.2 Mock API (MSW)

- [ ] Mock Service Worker in `apps/web/src/mocks/`, enabled by `NEXT_PUBLIC_API_MOCKING=enabled`; handlers for every endpoint in the contract 🔴
- [ ] Fixtures: ~60 books from an Open Library sample (English + German, a few works with two formats, a few without covers) + Faker users/orders, **validated against the shared Zod schemas** in a test 🔴
- [ ] Mock search: naive price / pages / language / author + keyword filter that returns the real `interpreted` chip shape, so the search UI is complete before pgvector exists 🔴
- [ ] Mock auth: signed-in customer / signed-in admin / signed-out, switchable from a dev-only toolbar 🔴
- [ ] Mock cart + checkout + orders kept in memory, so the full purchase flow is clickable 🔴
- [ ] Mock cover upload (returns a fixture URL in the Cloudinary shape) 🟡
- [ ] Mock socket emitter (dev only) pushing fake `order.created` / `order.paid` / `stock.low` events every few seconds 🔴
- [ ] Dev toolbar toggles: slow responses (2s), forced 500s, empty results. Every loading, error and empty state is built against these 🔴
- [ ] MSW handlers reused later in React Testing Library tests 🟡

---

# PHASE 3 — Frontend Foundation & Design System

> `GATE 1 · ALPHA` (on mock data)

### 3.1 Setup

- [ ] `apps/web` (scaffolded in 1.2) extends the strict base `tsconfig` from `packages/config` 🔴
- [ ] Typed API client in `lib/api.ts` (fetch wrapper: base URL, auth header, refresh-on-401 once, typed errors) 🔴
- [ ] TanStack Query provider; query-key factory (`bookKeys.list(filters)` etc.); sensible `staleTime` 🔴
- [ ] Server Components fetch catalog/book data for SEO (public, no auth needed); client components use TanStack Query for interactive parts 🔴
- [ ] ⚠ `/account` and `/admin` data is fetched **on the client** (or through the Next.js proxy, which forwards cookies). Server Components can't see an access token kept in browser memory 🔴
- [ ] Book pages use **ISR on demand** (`generateStaticParams` returns none or only a few, `dynamicParams: true`). Nothing pre-renders every book at build time, so Vercel builds never wait on a sleeping Render API 🔴
- [ ] Auth context: access token in memory, silent refresh on load, `useUser()` hook, protected route wrapper for `/account` and `/admin` 🔴
- [ ] ★ **Single-flight refresh**: concurrent 401s share one refresh promise, and a cross-tab lock (`navigator.locks`, BroadcastChannel to share the new token) stops two tabs refreshing at once. Without this, two tabs or React StrictMode trigger reuse detection and log the user out (see 10.1) 🔴
- [ ] `next/image` `remotePatterns` allows `covers.openlibrary.org` and the Cloudinary domain 🔴
- [ ] Sentry Next.js SDK 🔴
- [ ] Deploy to Vercel **in week 1** (on mock data) and keep it deployed. Hosting problems are found early, not at the end 🔴

### 3.2 Design system

- [ ] Design direction decided before components: palette (warm, independent-bookshop feel), type scale (a good serif for titles), spacing, radius, motion 🔴
- [ ] Tokens as CSS variables in `globals.css` + Tailwind `@theme`. **Nothing else in that file** (see 1.5) 🔴
- [ ] Fonts via `next/font` 🔴
- [ ] Base components, one per file, variants as a `const` map resolved with `cn()`: Button, Input, Textarea, Select, Checkbox, Badge, Card, Dialog, Drawer, Toast, Skeleton, Tabs, Tooltip, Pagination, EmptyState, PriceTag, BookCover 🔴
- [ ] `PriceTag` formats with `Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })` from cents, with **"inkl. 7% MwSt."** (plus "zzgl. Versand" linking to shipping info) next to the price. The only place money is formatted. No strike-through sale price variant: Buchpreisbindung (see 0.1) 🔴
- [ ] `BookCover`: fixed 2:3 aspect ratio, `next/image` for real covers, and a **generated typographic fallback** (title + author on a colour picked from the genre) when a book has no cover 🔴
- [ ] Dark/light mode, system default, no flash 🟡
- [ ] Loading skeleton for every data view; error state for every view; empty state for every list 🔴
- [ ] Error boundaries per major section with a working "Try again" 🔴

### 3.3 Forms

- [ ] React Hook Form + `zodResolver` with schemas imported from `packages/shared` 🔴
- [ ] Server validation errors mapped back onto fields 🔴
- [ ] Accessible errors (`aria-invalid`, `aria-describedby`), submit disabled while pending 🔴

---

# PHASE 4 — Shop UI

> `GATE 1 · ALPHA` (on mock data)

### 4.1 Home & catalog

- [ ] Home: hero, **smart search bar front and centre** with example prompts ("a cozy mystery set in winter under €15", "a short book for a train ride", "something like The Hobbit but for adults", "ein spannender Krimi unter 12 Euro"), featured genres, bestsellers, new releases 🔴
- [ ] Catalog `/books/[genre]`: filter sidebar (price range, format, language, length in pages, published year, rating, in stock), sort (relevance, price, newest, rating), pagination; **filters synced to the URL** 🔴
- [ ] Mobile filter drawer 🔴
- [ ] Book card: cover, title, author(s), format, price, rating, quick-add 🔴
- [ ] Author page `/authors/[slug]`: name, short bio (if the source has one), all their books 🟡

### 4.2 ★ Smart search UI

- [ ] Search results page `/search?q=` showing **interpreted chips** ("Under €15", "Mystery", "Under 200 pages", "In German", "By Haruki Murakami", "Like: The Hobbit") the user can remove to refine 🔴
- [ ] Debounced instant suggestions dropdown (books + authors, keyboard navigable) 🟡
- [ ] "Why this result" hint on each result (e.g. "matches: mystery · winter · under €15") 🟡
- [ ] Designed zero-result state with in-budget suggestions 🔴
- [ ] Click tracking → `SearchLog` 🟡

### 4.3 Book page

- [ ] Cover, title, author(s) linked to author pages, price, stock state ("Only 3 left"), format, pages, language, publisher, published year, ISBN, description, add to cart with qty 🔴
- [ ] **"Other formats"**: the other editions of the same `Work` (e.g. paperback €12 · hardcover €24), each linking to its own page 🔴
- [ ] ★ **"Books like this"**: nearest books by embedding, excluding other editions of the same work 🔴
- [ ] Reviews list + write review (signed-in, verified purchase badge) 🟡
- [ ] SEO metadata + **`Book` + `Product` JSON-LD** (ISBN, author, price, availability, rating) 🔴
- [ ] Open Library attribution link on the cover 🟡

### 4.4 Cart & checkout

- [ ] Cart drawer + `/cart` page; qty steppers; optimistic updates with rollback toast on failure 🔴
- [ ] Zustand `cartStore` mirrors the server cart for instant UI (optimistic add/remove/qty), reconciled by TanStack Query 🔴
- [ ] Zustand persisted to `localStorage` only for guests, with a schema version, using **`skipHydration`** and rehydrating after mount. Otherwise the server renders an empty cart, the client renders the stored one, and the cart badge throws a hydration mismatch 🟡
- [ ] Cart shows warnings for books that went out of stock or changed price since added 🟡
- [ ] Checkout form (React Hook Form + shared Zod schema), step by step: email, shipping address, shipping method 🔴
- [ ] Order summary shows the **7% VAT included** in the total 🔴
- [ ] Payment step as a placeholder component with the same props the Stripe Payment Element will need; real Stripe is wired in Phase 18 🔴
- [ ] Guest checkout allowed; "create account" offered after purchase 🟡
- [ ] Confirmation page shows order number, items, total, and a "payment processing" state that polls order status 🔴

### 4.5 Account

- [ ] `/auth/signin`, `/auth/register`, Google button, password reset pages 🔴
- [ ] `/account/orders` list + order detail with status timeline 🔴
- [ ] `/auth/verify-email` page + "check your inbox" state after registration; resend link 🔴
- [ ] `/account/settings` (name, password, linked Google account, delete account) 🟡

### 4.6 Demo notice & German legal pages

- [ ] **Demo-shop banner on every page**: "Demo shop. Payments are Stripe test mode, no real orders are shipped, use card 4242 4242 4242 4242". Not dismissible on checkout 🔴
- [ ] Checkout repeats the notice above the payment step 🔴
- [ ] **Impressum** page (simple version: name, contact address, email), linked from the footer 🔴
- [ ] **Datenschutzerklärung** page: what data is stored, why, how long, and the processors used (Vercel, Render, Neon, Upstash, Stripe, Google OAuth, Cloudinary, Resend, Sentry; covers load from Open Library, so the visitor's IP reaches it), linked from the footer 🔴
- [ ] Short "About our prices" note linked from `PriceTag`: fixed book prices (Buchpreisbindung) and 7% VAT 🟡
- [ ] Cookie notice only if non-essential cookies are ever added (auth cookies are essential) 🟢

---

# PHASE 5 — Admin Panel UI + Live Order Feed UI

> `GATE 1 · ALPHA` (on mock data)

### 5.1 Admin pages (role `ADMIN` only, enforced server-side)

- [ ] Admin layout: sidebar (Dashboard, Orders, Books, Authors, Inventory, Customers, Search insights) 🔴
- [ ] Dashboard KPIs: revenue today/7d/30d, orders, AOV, top books, low-stock count 🔴
- [ ] Revenue chart (last 30 days) 🟡
- [ ] Orders table: filter by status/date, search by number/email, detail drawer, status actions 🔴
- [ ] Books table + create/edit form (RHF + Zod): ISBN (validated ISBN-13 checksum), work, authors (multi-select, create new), format, pages, language, year, publisher, genre, subjects, price, active toggle 🔴
- [ ] Cover: keep the Open Library cover, or upload a custom one to Cloudinary (drag & drop, alt text) 🔴
- [ ] **No sale-price field** on the form: new books can't be discounted (Buchpreisbindung) 🔴
- [ ] "Fill from ISBN" button: looks the edition up in Open Library and pre-fills the form 🟢
- [ ] Inventory view: stock levels, thresholds, inline restock 🔴
- [ ] Customers list with order counts and lifetime value 🟡
- [ ] **Search insights**: top queries, zero-result queries, click-through rate (from `SearchLog`) 🟡

### 5.2 ★ Live order feed UI (against the mock socket from Phase 2)

- [ ] Live feed panel with new-order toast + sound toggle; TanStack Query cache updated from socket events (`setQueryData`) so tables refresh without refetch storms 🔴
- [ ] Reconnect with backoff; on reconnect, refetch missed orders since the last seen timestamp 🔴
- [ ] Socket client hidden behind one `useOrderFeed()` hook, so swapping the mock emitter for the real gateway (Phase 17) touches one file 🔴

---

# PHASE 6 — Local Infrastructure (Docker)

> `GATE 1 · ALPHA`

- [ ] `docker-compose.yml`: `pgvector/pgvector` Postgres image, Redis, Mailpit (SMTP + web UI) 🔴
- [ ] Named volumes for Postgres + Redis data; healthchecks on every service 🔴
- [ ] `pnpm dev` starts web + api against the Compose services; one command to start everything 🔴
- [ ] `Dockerfile` for the API (multi-stage: deps → build → slim runtime, non-root user) 🔴
- [ ] **Embedding model files copied into the image** at build time (transformers.js `env.localModelPath`, `allowRemoteModels = false` in prod). Otherwise every Render cold start downloads the model again 🔴
- [ ] Optional `api` + `worker` services in Compose so the full stack runs in containers 🟡
- [ ] Stripe CLI documented for local webhooks: `stripe listen --forward-to localhost:4000/api/v1/payments/webhook` (the path includes the global prefix; see Phase 9) 🔴
- [ ] `README` "Run locally in 5 minutes" section verified on a clean clone 🔴

---

# PHASE 7 — Data Model & Migrations

> `GATE 1 · ALPHA`

### 7.1 Prisma schema

- [ ] `User` (email unique, `emailVerifiedAt` nullable, passwordHash nullable, name, role `CUSTOMER | ADMIN`, createdAt) 🔴
- [ ] `EmailVerificationToken` (hashed token, userId, expiresAt) 🔴
- [ ] `Account` (provider, providerAccountId) for Google linking, unique on `(provider, providerAccountId)` 🔴
- [ ] `Genre` (slug unique, name, parentId for one level of nesting, e.g. Fiction → Mystery) 🔴
- [ ] `Author` (slug unique, name, `openLibraryKey` unique nullable, bio?) 🔴
- [ ] `Work` (title, `openLibraryKey` unique nullable, first published year): groups the editions of one book 🔴
- [ ] ★ `Product` = **one edition**: slug unique, `isbn` (ISBN-13) unique, `workId`, title, subtitle?, description, `format` enum (`PAPERBACK | HARDCOVER`), `pages`, `language` (ISO 639-1: `en`, `de`), `publishedYear`, `publisher`, priceCents, stock, isActive, `tags String[]` (subjects), genreId, `coverId` (Open Library) nullable, ratingAvg, ratingCount, timestamps. **No `compareAtCents`**: Buchpreisbindung 🔴
- [ ] `ProductAuthor` join table (productId, authorId, `position` for author order, `role` `AUTHOR | TRANSLATOR | EDITOR`): many-to-many 🔴
- [ ] `Product.authorNames` (text, denormalized "Haruki Murakami, Jay Rubin"), written in the same transaction as `ProductAuthor` rows. A generated `tsvector` column can only read its own row, so it needs the names on the product 🔴
- [ ] `ProductImage` (url, alt, position, Cloudinary `publicId`) for custom covers uploaded in the admin; Open Library covers come from `coverId` 🟡
- [ ] `ProductEmbedding`: `productId`, `embedding Unsupported("vector(384)")`, `model`, `contentHash`, `updatedAt` 🔴
- [ ] `Cart` + `CartItem` (userId nullable for guest carts, guest token, quantity, unique `(cartId, productId)`) 🔴
- [ ] `Order` (number, userId?, email, status enum, subtotal/shipping/total cents, `vatCents`, currency, shipping address `Json`, stripePaymentIntentId unique) 🔴
- [ ] `OrderItem`: **snapshot** of title, authors, format, ISBN, unit price and VAT rate (`vatRateBps` = 700) at purchase time, so later changes don't rewrite history 🔴
- [ ] `Review` (rating 1–5, body, one per user per product, `verifiedPurchase`) 🟡
- [ ] `StripeEvent` (`id` = Stripe event id, primary key) for webhook idempotency 🔴
- [ ] `SearchLog` (query, parsed filters, result ids, clicked id, latency) to feed search evaluation 🟡
- [ ] `OrderStatus` enum: `PENDING → AUTHORIZED → PAID → FULFILLED → SHIPPED → DELIVERED`, plus `CANCELLED`, `EXPIRED`, `REFUNDED` (`AUTHORIZED` = payment authorised and stock reserved, not yet captured) 🔴

### 7.2 Indexes & extensions

- [ ] Migration enables `CREATE EXTENSION IF NOT EXISTS vector` and `pg_trgm` 🔴
- [ ] **No vector index by default.** At 300–1,000 books an exact scan takes milliseconds and is always correct, even with strict filters 🔴
- [ ] Optional, for learning: **HNSW** index with `vector_cosine_ops` (raw SQL). ⚠ HNSW finds ~40 nearest candidates first and filters after, so "under €15, in German, under 200 pages" can return 3 results or none. If you add it, use pgvector's **iterative index scans** (needs pgvector ≥ 0.8; check Neon's version with `SELECT extversion FROM pg_extension WHERE extname = 'vector'`) set with **`SET LOCAL hnsw.iterative_scan = relaxed_order`** inside a transaction. A plain `SET` doesn't survive Neon's pooled connections 🟢
- [ ] Generated `tsvector` column on product (title + `authorNames` weight A, tags B, description C) using the `'simple'` config (see 0.1), + GIN index 🔴
- [ ] `pg_trgm` GIN indexes on `Product.title` and `Author.name` for typo tolerance ("Murakmi" → Murakami, "Hobit" → The Hobbit) 🔴
- [ ] B-tree indexes: `Product(genreId, isActive)`, `Product(priceCents)`, `Product(language)`, `Product(pages)`, `Product(publishedYear)`, `Product(workId)`, `ProductAuthor(authorId)`, `Order(userId, createdAt)`, `Order(status)` 🔴
- [ ] DB-level `CHECK (stock >= 0)`, `CHECK (price_cents >= 0)`, `CHECK (pages > 0)` constraints 🔴

### 7.3 Migration hygiene

- [ ] Every schema change is a named migration; never `db push` against Neon 🔴
- [ ] ★ **Protect raw SQL from Prisma.** Prisma doesn't know about the vector index or the generated `tsvector`, so a later `migrate dev` generates `DROP` statements for them: 🔴
  - declare those columns in the schema as `Unsupported("vector(384)")` / `Unsupported("tsvector")`
  - declare extensions with the `postgresqlExtensions` preview feature (`extensions = [vector, pg_trgm]`)
  - always create migrations with **`prisma migrate dev --create-only`** and read every migration file before applying it; any `DROP` you didn't write is a bug
- [ ] `prisma migrate deploy` runs in CI/CD before the API starts 🔴
- [ ] Neon branch per preview/testing if needed (Neon branching is free) 🟢

---

# PHASE 8 — Seed Data Pipeline

> `GATE 1 · ALPHA`

- [ ] `scripts/fetch-sources.ts`: Open Library Search API, **~20 subjects × up to 50 books**, English + German (`language=eng` / `language=ger`), saved to `data/raw/` (gitignored). Rate-limited (≤1 request/second), cached so reruns make no new calls, `User-Agent` with a contact email. Anything bigger uses the monthly dump instead 🔴
- [ ] Google Books lookups **only for books with no description**, cached, with a hard stop well under the ~1,000 requests/day limit; resumes the next day from the cache 🔴
- [ ] Covers stored as Open Library **cover IDs** (`covers.openlibrary.org/b/id/{coverId}-M.jpg`), never fetched by ISBN (rate-limited, 403s). Books without a cover ID get the generated `BookCover` fallback 🔴
- [ ] `scripts/normalize.ts`: maps every source into the shared `BookSeed` Zod schema; rejects invalid rows with a report 🔴
- [ ] Editions grouped into `Work`s by Open Library work key; authors deduplicated by Open Library author key 🔴
- [ ] Dedupe editions by ISBN-13 (convert ISBN-10 → ISBN-13) 🔴
- [ ] Only `en` and `de` editions kept; at least one physical format and a page count required 🔴
- [ ] ⚠ **Budget extra time for this phase.** Open Library data is messy: missing descriptions, missing page counts, subjects in mixed languages and granularity ("Fiction, mystery & detective, general"), odd formats ("Mass Market Paperback"). Keep a rejected-rows report 🔴
- [ ] Subjects mapped to ~20 genres by rules (a lookup table), not by hand; the cleaned subjects stay as tags 🟡
- [ ] Prices generated by format: **paperback €8–15, hardcover €18–30**, rounded to `.99` or `.00`; one fixed price per edition (Buchpreisbindung) 🔴
- [ ] `prisma/seed.ts`: **idempotent upsert** by ISBN / slug; genres → authors → works → editions → covers → users (1 admin, ~50 customers) → orders (Faker, fixed seed for determinism) 🔴
- [ ] Reviews from **~30 hand-written template reviews** (book-specific: pacing, characters, endings; varied length and rating, some in German) mixed across books, never Faker text. Or leave reviews out of the MVP 🟡
- [ ] Seed **computes all book embeddings locally** and writes them to the DB. Production never bulk-embeds; the deployed API only embeds search queries and single edited books 🔴
- [ ] `pnpm db:reset` = drop + migrate + seed, for local only 🔴
- [ ] Demo admin + demo customer accounts with documented credentials (demo env only) 🔴

---

# PHASE 9 — API Foundation (NestJS)

> `GATE 1 · ALPHA`

- [ ] Grow the `apps/api` skeleton from 1.2 into one module per domain (see folder structure) 🔴
- [ ] Config module with **Zod-validated env**; the app refuses to boot on missing/invalid vars 🔴
- [ ] `PrismaService` (singleton, graceful shutdown hooks) 🔴
- [ ] Validation via `nestjs-zod` using the schemas from `packages/shared`, so the same schema validates the form and the request 🔴
- [ ] Swagger at `/docs` generated from the Zod DTOs; bearer auth configured in Swagger UI 🔴
- [ ] Helmet's default CSP blocks Swagger UI's scripts: relax the CSP **for `/docs` only**, keep the strict default everywhere else 🔴
- [ ] Global exception filter → consistent error shape `{ statusCode, error, message, details?, requestId }` 🔴
- [ ] Request ID middleware (header `x-request-id`), propagated to logs and Sentry 🟡
- [ ] Structured logging (`nestjs-pino`), no PII in logs 🟡
- [ ] Global prefix `/api/v1`; CORS allowlist for the web origin only; Helmet. The Stripe webhook lives at `/api/v1/payments/webhook`, and every doc, CLI command and Stripe dashboard entry uses that exact path 🔴
- [ ] Health endpoints: `/health` (liveness) and `/health/ready` (DB + Redis via `@nestjs/terminus`) 🔴
- [ ] Pagination convention: cursor or `page/limit` (max 100), the same shape everywhere 🔴
- [ ] **Deploy the API skeleton to Render as soon as it boots**, and check memory (512 MB on the free tier) with the embedding model loaded. NestJS + ONNX model + BullMQ worker in one process is tight; measure RSS now, not at launch 🔴

---

# PHASE 10 — Auth (JWT + Google OAuth2)

> `GATE 1 · ALPHA`

### 10.1 Email + password

- [ ] Register / login endpoints; passwords hashed with **`@node-rs/argon2`** (prebuilt binaries, so no native build tools are needed in Docker) 🔴
- [ ] ★ **Email verification at registration**: hashed one-time token, emailed via the job queue, 24h expiry; `emailVerifiedAt` set on confirm. Unverified accounts can sign in but can't be linked to Google (see 10.2) 🔴
- [ ] **Access token** (JWT, ~15 min) in memory on the client; **refresh token** (~7 days) in an `httpOnly`, `Secure`, `SameSite` cookie 🔴
- [ ] ★ Refresh tokens **rotate** on every use; stored hashed in Redis keyed by session id; reuse of an old token revokes the whole session family 🔴
- [ ] ★ **~30-second grace window**: the previous refresh token is still accepted (returning the same new pair) for 30s after rotation, so two tabs or StrictMode double-calls don't look like token theft. Reuse **after** the window still revokes the family. Client side: single-flight + cross-tab lock (see 3.1) 🔴
- [ ] Logout revokes the session in Redis; "log out everywhere" revokes all sessions for the user 🟡
- [ ] Rate limit on login/register (by IP + email) 🔴
- [ ] Password reset via emailed one-time token (BullMQ email job), token hashed, 30-min expiry 🟡

### 10.2 Google OAuth2

- [ ] Passport Google strategy; authorization-code flow with `state` (CSRF) 🔴
- [ ] ★ Account linking **only when both sides are verified**: Google says `email_verified: true` **and** the existing account has `emailVerifiedAt`. Otherwise an attacker registers `victim@gmail.com` with a password, the real owner later signs in with Google, the accounts merge, and the attacker is in. If the existing account is unverified: don't link; either reject with "verify your email first" or drop the unverified password and let Google take the account 🔴
- [ ] After callback, issue the same access/refresh pair as email login (one session model) 🔴

### 10.3 Authorization

- [ ] `JwtAuthGuard` + `RolesGuard` with `@Roles('ADMIN')`; admin routes deny by default 🔴
- [ ] Ownership checks: a customer can only read their own orders (test for this) 🔴
- [ ] ⚠ Cookie domain plan: web on Vercel and API on Render are different sites. Either serve both under one parent domain (`shop.x` + `api.x`) **or** proxy the API through Next.js rewrites so cookies are first-party. Decide before building the client 🔴

---

# PHASE 11 — Catalog API

> `GATE 1 · ALPHA`

- [ ] `GET /books`: filters (genre, author, price min/max, format, language, pages min/max, published after/before, in-stock, tags, rating ≥), sort (relevance, price asc/desc, newest, rating), pagination 🔴
- [ ] `GET /books/:slug`: full detail with authors, genre, cover, rating summary, and the **other editions of the same work** 🔴
- [ ] `GET /books/:slug/similar`: "books like this" from embeddings (free once Phase 12 exists; until then same genre + overlapping tags) 🔴
- [ ] `GET /authors/:slug`: author with their books 🟡
- [ ] `GET /genres`: tree with book counts 🔴
- [ ] `GET /books/:slug/reviews` + `POST` (auth, verified-purchase flag computed server-side) 🟡
- [ ] Admin CRUD: `POST/PATCH/DELETE /admin/books` (soft delete via `isActive`), `POST/PATCH /admin/authors`, `POST /admin/works`; ISBN-13 checksum validated in the shared schema 🔴
- [ ] ★ **Buchpreisbindung enforced in the API**, not only the UI: there is no sale-price field, and nothing in checkout can lower the price of a book 🔴
- [ ] `POST /admin/uploads/sign` returns a **signed Cloudinary upload** (folder, allowed formats, max size) for custom covers; the browser uploads directly, so the API never handles file bytes 🔴
- [ ] Admin writes invalidate **both caches**: Redis keys (see Phase 16) **and** Next.js ISR, by calling a secret-protected `POST /api/revalidate` route on the web app with the right cache tags (`book:{slug}`, `work:{id}`, `author:{slug}`, `genre:{slug}`, `books`) 🔴
- [ ] Book create/update **enqueues an embedding job** when title/authors/subjects/description change (compare `contentHash`) 🔴
- [ ] Response uses Prisma `select`, never the whole row 🟡

---

# PHASE 12 — ★ Smart Search (pgvector)

> `GATE 1 · ALPHA`: this is the feature that impresses. Build it carefully and measure it.

### 12.1 Embeddings

- [ ] `EmbeddingService` interface (`embed(texts): number[][]`) so the provider can be swapped 🔴
- [ ] Default implementation: **transformers.js** with `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (384 dims, quantized), running inside the API/worker, loaded from files bundled in the image (see Phase 6). Free, no external calls, no API key. Multilingual is required: the books and the queries are in English and German 🔴
- [ ] Model loaded once at startup and reused; batch embedding for seeding 🔴
- [ ] Book document text = **`title + authors + subjects + description`**, built by one pure function with a unit test 🔴
- [ ] ⚠ The model reads only the first ~128 tokens: put title, authors and subjects first, and trim the description, so long blurbs don't push the useful part out 🟡
- [ ] `contentHash` skips re-embedding unchanged books 🟡
- [ ] Normalize vectors; store `model` name so a model change forces a full re-embed 🟡

### 12.2 Query understanding (deterministic first)

- [ ] ★ Pure `parseQuery()` function extracts **hard constraints** before any vector math, in English and German: 🔴
  - price: "under €15", "below 15 euros", "less than 15", "between 10 and 20", "unter 12 Euro", "bis 12€", "cheap" / "günstig" → `priceMaxCents` etc.
  - length: "under 200 pages", "unter 200 Seiten" → `pagesMax` (hard). "short", "quick read", "for a train ride", "kurz" → prefer `pages < 250` (soft boost, not a filter)
  - author: "by Murakami", "von Murakami" → author filter, resolved with `pg_trgm` against `Author.name`, so "Murakmi" still works
  - language: "in German", "auf Deutsch", "German books", "in English", "auf Englisch" → `language`
  - year: "published after 2015", "since 2015", "nach 2015", "from the 90s" → `publishedYearMin/Max`
  - format: "paperback" / "Taschenbuch", "hardcover" / "gebunden" → `format`
  - genre hints: "mystery" / "Krimi", "fantasy", "sci-fi", "romance", "thriller" → genre / tag filters
  - stock: always in-stock only
  - intent words: "gift", "present", "Geschenk" → prefer hardcover (soft boost)
- [ ] ★ **"Like X"** detection: "like The Hobbit", "similar to Dune", "wie Der Hobbit" → find X by trigram title match, use **X's stored embedding** as the query vector (blended with the embedding of the rest of the text, e.g. "but for adults"). X itself and other editions of X's work are excluded from the results 🔴
- [ ] The remaining text ("cozy", "set in winter", "for adults") becomes the semantic query 🔴
- [ ] Parser is fully unit-tested with a table of ≥40 phrasings in both languages, including "15€", "€15,00", "15 Euro", and the four demo queries 🔴
- [ ] Hard constraints are **never relaxed**: a €16 book must never appear for "under €15", a 250-page book never for "under 200 pages", an English book never for "auf Deutsch" 🔴

### 12.3 ★ Hybrid retrieval

- [ ] SQL (raw, parameterized) = hard filters in `WHERE` + vector similarity `ORDER BY embedding <=> $query LIMIT 50`, as an **exact scan** (see 7.2), so strict filters never starve the result list 🔴
- [ ] Parallel full-text query (`ts_rank` on the `tsvector`, which includes author names) over the same filters, plus `pg_trgm` similarity on title for typo'd titles 🔴
- [ ] Merge the lists with **Reciprocal Rank Fusion** (`1 / (k + rank)`, k = 60). A pure function with tests 🔴
- [ ] Group results by `Work`: show one edition per work (the in-stock, cheapest-matching one) with "also in hardcover" 🔴
- [ ] Small rerank boosts: rating, in-stock depth, the soft preferences from the parser (short, gift); weights in one config object 🟡
- [ ] Zero-result fallback: relax soft preferences only (never price, pages, language or author), then suggest popular books in budget 🔴
- [ ] `GET /search?q=` returns books + `interpreted` (the parsed filters, including the resolved "like X" book) so the UI can show chips 🔴
- [ ] Results cached in Redis by normalized query + filters (short TTL) 🟡
- [ ] Every search written to `SearchLog`; result clicks reported back 🟡

### 12.4 ★ Prove it works (the interview part)

- [ ] `search-eval/queries.json`: **≥40 labelled queries** (English + German, including the four demo queries) with expected relevant ISBNs / work keys 🔴
- [ ] `pnpm search:eval` prints **Recall@10, MRR, nDCG@10** for: keyword-only, vector-only, hybrid 🔴
- [ ] Results table committed to `docs/SEARCH.md`. Hybrid must beat both baselines, or the design changes 🔴
- [ ] Latency measured (p50 / p95) for the exact scan (`EXPLAIN ANALYZE` captured). If HNSW was added: compare latency **and** result counts under strict filters, with and without iterative scans 🟡
- [ ] Filtered-search check: for queries with strict filters, the result count equals the number of matching books (up to the limit) 🔴
- [ ] Multilingual check: German and English versions of the same query ("a thrilling crime novel under 12 euros" / "ein spannender Krimi unter 12 Euro") return overlapping top-10s 🔴
- [ ] Typo check: "Murakmi", "Tolkein", "Hobit" still find the right author / book 🟡
- [ ] "Books like X" check: for 10 well-known books, a reader would agree with most of the top 5 🟡
- [ ] Constraint-violation check in the eval: **0** results over budget, over the page limit, in the wrong language, by the wrong author, or out of stock 🔴
- [ ] `docs/SEARCH.md` explains: why embeddings, why hybrid, why RRF, why an exact scan at this size (and the HNSW filtering trap), why a local multilingual model, how "like X" works, and known failure cases 🔴

---

# PHASE 13 — Cart

> `GATE 1 · ALPHA`

- [ ] Server cart is the source of truth for signed-in users; guest cart keyed by a signed guest-token cookie 🔴
- [ ] **Merge on login**: guest items join the user cart (sum quantities, capped by stock) 🔴
- [ ] Endpoints: `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id` 🔴
- [ ] Prices always recomputed server-side. The client never sends a price 🔴
- [ ] After payment, remove **only the purchased items and quantities** from the cart (from the order snapshot), never clear the whole cart; the user may have added books in another tab 🔴

---

# PHASE 14 — ★ Checkout, Stripe & Orders

> `GATE 1 · ALPHA`: money and stock must be correct. This is the second interview story.

### 14.1 Checkout flow

- [ ] `POST /checkout`: validates cart → creates `Order(PENDING)` with item snapshots and the 7% VAT amount → creates Stripe **PaymentIntent with `capture_method: manual`** (amount from server totals, `metadata.orderId`) → returns `clientSecret` 🔴
- [ ] VAT computed from gross prices in one pure function (`vat = round(gross × 7 / 107)`), unit-tested; prices are never changed by it 🔴
- [ ] ★ Why manual capture: the card is only **authorised** at checkout. Stock is reserved in the webhook, and only then is the payment captured. If the book sold out, the authorisation is cancelled, so the customer is **never charged and refunded** 🔴
- [ ] Idempotency key on PaymentIntent creation (one per order) 🔴

### 14.2 ★ Webhooks (the source of truth)

- [ ] `POST /payments/webhook` with a **raw body** (NestJS `rawBody: true`) and `stripe.webhooks.constructEvent` signature verification 🔴
- [ ] ★ **Idempotent, and retry-safe**: insert `StripeEvent.id` **inside the same transaction** as the work it records. Unique-violation → already processed → return 200. Any failure → the whole transaction rolls back (event id included) → return 500 → Stripe's retry processes it again. (Inserting the id first and processing after means a crash halfway leaves the order unpaid forever, because the retry is ignored) 🔴
- [ ] `payment_intent.amount_capturable_updated` (authorised) → **one transaction**: insert event id, reserve stock for every item with the conditional update (all or nothing), order → `AUTHORIZED`, remove purchased items from the cart (see Phase 13) → after commit: enqueue a **capture job** 🔴
- [ ] Out of stock at authorisation → transaction: insert event id, order → `CANCELLED` (reason `OUT_OF_STOCK`) → after commit: **cancel the PaymentIntent** (release the authorisation), email the customer, alert admin. No charge, no refund 🔴
- [ ] Capture job: `stripe.paymentIntents.capture` with idempotency key `capture:{orderId}`, retried with backoff 🔴
- [ ] `payment_intent.succeeded` (captured) → transaction: insert event id, order `AUTHORIZED → PAID` → after commit: enqueue confirmation email + emit `order.paid` 🔴
- [ ] `payment_intent.payment_failed` / `payment_intent.canceled` → order stays `PENDING` or goes to `CANCELLED`; any reserved stock released 🔴
- [ ] `charge.refunded` → `REFUNDED` + stock restored 🟡
- [ ] Webhook never trusts the client redirect as proof of payment 🔴

### 14.3 ★ Inventory correctness (no overselling)

- [ ] Stock decrement is a **conditional update**: `UPDATE … SET stock = stock - $q WHERE id = $id AND stock >= $q`; 0 rows for any item → roll back the reservation → cancel the authorisation (see 14.2) 🔴
- [ ] Stock re-checked at checkout creation (fast failure for the customer) **and** at payment (authoritative) 🔴
- [ ] Concurrency test: 10 parallel purchases of the last 3 copies → exactly 3 succeed 🔴
- [ ] Abandoned `PENDING` orders expire after 24h (BullMQ repeatable job): order → `EXPIRED` **and its PaymentIntent is cancelled**, so a late payment can't arrive for a dead order 🔴
- [ ] `AUTHORIZED` orders whose capture keeps failing are flagged to admin before the authorisation expires (~7 days) 🟡

### 14.4 Orders

- [ ] `GET /orders` (own), `GET /orders/:number` (own, or admin) 🔴
- [ ] Status transitions enforced by one `canTransition(from, to)` function, unit-tested; illegal transitions rejected 🔴
- [ ] Admin: `PATCH /admin/orders/:id/status` (fulfil, ship with tracking number, cancel + refund) 🔴
- [ ] Order number human-friendly (`SW-2026-000123`), not the DB id 🟡
- [ ] Order confirmation and order detail show the VAT line ("darin enthalten 7% MwSt.: €0,98") 🟡

---

# PHASE 15 — Background Jobs (BullMQ)

> `GATE 2 · BETA`

- [ ] Separate **worker process** (`apps/api/src/worker.ts`) sharing modules with the API but not serving HTTP 🔴
- [ ] Queues: `email`, `inventory`, `embeddings`, `maintenance` 🔴
- [ ] **Order confirmation email** (React Email templates → Resend in prod, Mailpit locally) 🔴
- [ ] **Shipping update email** on status `SHIPPED` 🟡
- [ ] **Low-stock alert**: when stock crosses a per-book threshold → email admin + WebSocket notification sent from the worker via `@socket.io/redis-emitter` (see Phase 17), deduplicated: one alert per crossing 🔴
- [ ] **Verification + password-reset emails** (see 10.1) 🔴
- [ ] **Capture job** for authorised orders (see 14.2) 🔴
- [ ] **Back-in-stock** notify-me subscriptions 🟢
- [ ] **Embedding jobs** on book create/update; bulk re-embed command 🔴
- [ ] Retries with exponential backoff; failed jobs kept for inspection; job ids deterministic for dedupe (e.g. `email:order-confirm:{orderId}`) 🔴
- [ ] Bull Board (admin-only route) for inspecting queues 🟢
- [ ] ⚠ BullMQ **requires the `noeviction` memory policy**: check it in the Upstash console. Don't share an evicting instance between cache keys and queue data. Either use a separate database for the cache, or keep `noeviction` and give every cache key a TTL 🔴
- [ ] ⚠ Upstash free tier counts Redis commands, and BullMQ workers poll. Raise `drainDelay` and the stalled-check interval to cut commands per day, and watch usage in the Upstash console 🔴

---

# PHASE 16 — Redis Caching & Rate Limiting

> `GATE 2 · BETA`

- [ ] Cache-aside for `GET /genres`, `GET /books` (by normalized query), `GET /books/:slug`, `GET /books/:slug/similar` 🔴
- [ ] Explicit invalidation on admin book/author/genre writes (tag/prefix-based keys); TTL as a safety net 🔴
- [ ] Cache hit/miss counters logged; measured before/after latency in `docs/PERFORMANCE.md` 🟡
- [ ] Sessions / refresh tokens stored in Redis (see 10.1) 🔴
- [ ] `@nestjs/throttler` with Redis storage: tight limits on auth, search, checkout; looser elsewhere 🔴
- [ ] App keeps working (slower) if Redis cache is down. Cache errors are logged and never surfaced to users 🟡

---

# PHASE 17 — ★ Realtime Gateway (WebSockets)

> `GATE 1 · ALPHA`

- [ ] NestJS WebSocket gateway (Socket.IO), namespace `/admin` 🔴
- [ ] **Authenticated handshake**: JWT verified on connect, non-admins disconnected 🔴
- [ ] Client passes Socket.IO `auth` **as a function** that fetches a fresh access token on every (re)connect. A static token expires after 15 minutes and every reconnect after that fails 🔴
- [ ] Events: `order.created`, `order.paid`, `order.status_changed`, `stock.low`, all emitted **after the DB commit** 🔴
- [ ] Event payloads match the schemas in `packages/shared` defined in Phase 2 🔴
- [ ] **Socket.IO Redis adapter in the API** (required, not optional): `stock.low` and `order.paid` are produced by the worker, which has no socket server of its own. The worker publishes with **`@socket.io/redis-emitter`**, and the adapter delivers to connected admins. This also covers >1 API instance 🔴
- [ ] ⚠ Render free instances sleep after inactivity; the socket drops and reconnects. Document it, and handle it with the reconnect logic in 5.2 🟡

---

# PHASE 18 — Connect Frontend to the Real API

> `GATE 1 · ALPHA`: the finish line for Alpha. Mocks are switched off one area at a time.

- [ ] Switch off MSW per area, in this order: catalog → search → auth → cart → checkout → orders → admin → live feed. App works after each step 🔴
- [ ] Shape mismatches fixed **in `packages/shared`** (and both sides), never with ad-hoc adapters in components 🔴
- [ ] Real auth: silent refresh, refresh-on-401, cookie setup working across web and API (see 10.3) 🔴
- [ ] Guest cart → login → merge verified against the real API 🔴
- [ ] Stripe **Payment Element** replaces the placeholder (manual-capture PaymentIntent, so the confirmation page handles the `AUTHORIZED` "processing" state); test cards documented (`4242…`, 3-D Secure `4000 0025 0000 3155`, decline `4000 0000 0000 9995`) 🔴
- [ ] Confirmation page polls the real order status; the webhook may arrive after the redirect 🔴
- [ ] `useOrderFeed()` switched from the mock emitter to the real gateway with JWT handshake 🔴
- [ ] Every screen re-checked with real data: real latency, long titles and subtitles, many authors, missing covers, German umlauts, empty genres 🔴
- [ ] Two tabs open + StrictMode in dev: leave both idle past token expiry, then use both; nobody gets logged out 🔴
- [ ] Admin edit → book page updates (Redis **and** ISR invalidated) 🔴
- [ ] Smart search UI checked against real results: chips match what the parser extracted, "like X" resolves the right book 🔴
- [ ] MSW kept for unit/component tests only 🟡

---

# PHASE 19 — Testing

> `GATE 2 · BETA`

### 19.1 Unit (Vitest)

- [ ] Pure functions first: `parseQuery`, `reciprocalRankFusion`, `buildBookDocument`, `canTransition`, `vatFromGross`, ISBN-10 → 13 + checksum, cart totals, money formatting, cart merge 🔴
- [ ] NestJS services with mocked Prisma/Redis where logic is non-trivial 🟡
- [ ] React Testing Library: BookCard, BookCover fallback, cart store, search chips, checkout form validation, PriceTag 🔴

### 19.2 Integration (Vitest + real Postgres/Redis via Docker / Testcontainers)

- [ ] Auth: register, login, email verification, refresh rotation, reuse detection, Google account linking 🔴
- [ ] ★ Refresh race: two parallel refreshes with the same token inside the grace window → both succeed, session alive; reuse after the window → family revoked 🔴
- [ ] ★ Account takeover: unverified password account for `x@gmail.com` + Google sign-in for `x@gmail.com` → **not linked** 🔴
- [ ] Ownership: customer A cannot read customer B's order (403/404) 🔴
- [ ] Admin guard: customer token → 403 on every `/admin/*` route 🔴
- [ ] ★ Webhook: valid signature processed; invalid signature 400; **same event twice → processed once** 🔴
- [ ] ★ Webhook failure then retry: processing throws halfway → nothing committed (no event id, no stock change) → redelivery processes it correctly 🔴
- [ ] ★ Out of stock at authorisation → PaymentIntent cancelled, order `CANCELLED`, **customer never charged** 🔴
- [ ] Expired order → PaymentIntent cancelled 🟡
- [ ] ★ Concurrency: parallel checkouts of the last copies → no negative stock, no oversell 🔴
- [ ] Search: hard constraints never violated across the eval query set; strict filters still return every matching book 🔴
- [ ] Buchpreisbindung: no API path produces an order line below the book's list price 🟡
- [ ] Migrations: `prisma migrate diff` against the live schema produces no unexpected `DROP` (vector index, `tsvector`) 🔴

### 19.3 E2E (Playwright)

- [ ] Browse → search "a cozy mystery set in winter under €15" → add to cart → checkout with Stripe test card → confirmation 🔴
- [ ] Book page → "other formats" → switch to hardcover → add to cart 🟡
- [ ] Guest cart persists → login → carts merged 🔴
- [ ] Admin sees the new order appear in the live feed without reload 🟡
- [ ] Declined card shows a clear error and the order isn't marked paid 🔴
- [ ] Mobile viewport run of the purchase flow 🟡

### 19.4 Coverage

- [ ] Coverage reported in CI; target is meaningful coverage of `search`, `payments`, `orders`, `auth`, not a global % 🟡

---

# PHASE 20 — Security & Observability

> `GATE 2 · BETA`

- [ ] OWASP basics checked: SQL injection (all raw SQL parameterized), XSS (no `dangerouslySetInnerHTML` on user content or on book descriptions from external sources), CSRF (SameSite cookies + origin check on cookie-auth routes) 🔴
- [ ] Book descriptions from Open Library / Google Books sanitized at import (they can contain HTML) 🔴
- [ ] Secrets only in env vars on each host; Stripe **test** keys only; webhook secret per environment 🔴
- [ ] Input size limits (body size, query length for search) 🔴
- [ ] Admin actions audit-logged (who, what, when) 🟡
- [ ] `pnpm audit` / Dependabot enabled 🟡
- [ ] **Sentry** on web + api + worker: release tagging, source maps uploaded in CI, request id attached, PII scrubbed 🔴
- [ ] Alert on: webhook failures, job failure rate, 5xx spikes (Sentry alerts) 🟡
- [ ] GDPR basics: Datenschutz page (see 4.6), account deletion that anonymizes orders 🟡

---

# PHASE 21 — CI/CD & Deployment

> `GATE 2 · BETA`

### 21.1 GitHub Actions

- [ ] `ci.yml` on every PR: install (pnpm cache) → lint → type-check → unit tests → build (Turborepo remote/local cache) 🔴
- [ ] Integration job with Postgres (pgvector image) + Redis service containers 🔴
- [ ] Playwright job against the built app (stores traces/screenshots on failure) 🟡
- [ ] `check:styles` job (styling rule) 🟡
- [ ] Branch protection: main requires green CI 🔴
- [ ] Deploy workflow on `main`: `prisma migrate deploy` → deploy API + worker → Vercel deploy → Sentry release 🔴

### 21.2 Hosting

- [ ] **Neon**: project created, `vector` + `pg_trgm` extensions enabled, pooled connection string for the app, direct string for migrations 🔴
- [ ] **Upstash**: Redis database, TLS URL, `maxRetriesPerRequest: null` for BullMQ, eviction **off** (`noeviction`, see Phase 15) 🔴
- [ ] **Cloudinary**: account, upload preset / signing secret in API env, folder per environment 🔴
- [ ] **Render** (or Railway): API web service from the Dockerfile + worker as a background worker; health check path set 🔴
  - ⚠ Render free web services sleep after ~15 min idle (slow first request; sockets drop) and free tiers don't include background workers. Railway gives trial credit, not a permanent free tier. Run the worker **inside the API process** on free tiers (flagged by env var) and split it out when paying 🔴
  - ⚠ **512 MB RAM** on Render free. API + quantized embedding model + in-process worker must fit: watch memory metrics after deploy, keep bulk embedding out of production (see Phase 8), and split the worker out first if it doesn't fit 🔴
- [ ] **Vercel**: `apps/web` with Turborepo root settings; env vars per environment; preview deploys on PRs 🔴
- [ ] Stripe webhook endpoint registered for `https://<api>/api/v1/payments/webhook` (test mode) with the events used in 14.2 🔴
- [ ] Revalidation secret shared between API and web (see Phase 11) 🔴
- [ ] Google OAuth redirect URIs for local + production 🔴
- [ ] Custom domain (optional) with API on a subdomain, which also solves the cookie issue in 10.3 🟢
- [ ] Production seed run once (from the cached `data/raw/`, so no new Open Library / Google Books calls); demo accounts verified 🔴
- [ ] Uptime check (free tier: UptimeRobot / Better Stack) pinging `/health` 🟢

---

# PHASE 22 — Performance, SEO & Accessibility

> `GATE 3 · LAUNCH`

- [ ] Lighthouse ≥ 90 on home, catalog, book page (mobile) 🔴
- [ ] `next/image` everywhere with sizes; LCP image prioritized 🔴
- [ ] Book/genre/author pages rendered with on-demand ISR + tag revalidation on admin edits (see 3.1 and Phase 11) 🔴
- [ ] Bundle analysis; admin code never shipped to shop pages 🟡
- [ ] `sitemap.xml`, `robots.txt`, canonical URLs (one per edition; other formats link to each other), Open Graph images per book (the cover) 🔴
- [ ] `lang="de"` on German titles and descriptions inside the English page, so screen readers pronounce them correctly 🟡
- [ ] Keyboard-only purchase flow works; visible focus rings; skip link 🔴
- [ ] Color contrast AA (including generated fallback covers); `prefers-reduced-motion` honored; axe checks in Playwright 🔴
- [ ] Responsive at 320 / 768 / 1440; zero horizontal scroll 🔴

---

# PHASE 23 — Documentation (portfolio-facing)

> `GATE 3 · LAUNCH`

- [ ] Project `README.md` (replaces this checklist at the repo root; move the checklist to `docs/CHECKLIST.md`): pitch, live demo link, demo credentials, screenshots/GIF, stack, architecture diagram 🔴
- [ ] README section **"German book rules"**: Buchpreisbindung (why there are no discounts on new books) and 7% VAT on books 🔴
- [ ] `docs/ARCHITECTURE.md`: request flow, checkout/webhook sequence diagram, job flow, realtime flow 🔴
- [ ] `docs/SEARCH.md`: the smart search design + **eval results table** (see 12.4) 🔴
- [ ] `docs/PAYMENTS.md`: authorise → reserve → capture, idempotency inside the transaction, webhook-as-source-of-truth, no-oversell strategy, expiry, VAT, tested how 🔴
- [ ] `docs/AUTH.md`: refresh rotation + grace window + cross-tab lock, and the verified-email linking rule (the account-takeover case) 🟡
- [ ] `docs/DATA_SOURCES.md`: Open Library, Google Books, their terms and how the seed respects them 🔴
- [ ] `docs/DECISIONS.md`: short ADRs (why NestJS, why one Next app, why one product per edition, why local multilingual embeddings, why RRF, why integer cents) 🟡
- [ ] Swagger link in the README 🔴
- [ ] "Interview talking points" section: 5 bullets you can explain without notes 🟡

---

# PHASE 24 — v2: Grounded Shopping Assistant

> `GATE 3 · LAUNCH` or later. **Start only after Phase 12 eval numbers are good.** The assistant reuses search and does not replace it.

- [ ] Chat UI (drawer on shop pages), streaming responses 🔴
- [ ] LLM with **tool calling**; tools map 1:1 to the shop's own API, with no free-form answers about books: 🔴
  - `search_books(query, maxPriceCents?, genre?, language?, pagesMax?)` → calls the Phase 12 search
  - `similar_books(slug)` → "books like X"
  - `get_book(slug)`
  - `get_order_status(orderNumber)` → **only for the signed-in user's own orders** (ownership enforced in the API, not in the prompt)
  - `add_to_cart(productId, qty)` (requires user confirmation in the UI)
- [ ] System prompt: answer only about the shop, every recommended book must come from a tool result, and say "I can't help with that" otherwise 🔴
- [ ] Book mentions rendered as real book cards from tool data (the model can't invent a price or a book) 🔴
- [ ] Per-user/IP rate limit + daily token budget; conversation length cap 🔴
- [ ] Prompt-injection hygiene: book descriptions and reviews are treated as data; tools are read-only except `add_to_cart` 🔴
- [ ] Eval set: 20 conversations (budget gifts, "like X", order status, off-topic, injection attempts) with pass/fail checks 🟡
- [ ] Provider behind an interface; free-tier model choice documented 🟡

---

# Deferred — adopt only when a real constraint demands it

- [ ] Multi-currency / more languages: _trigger:_ real users outside the EUR / English–German market
- [ ] Elasticsearch / dedicated search engine: _trigger:_ pgvector + FTS measurably can't keep up (it won't at this size)
- [ ] Hosted embedding API (OpenAI/Gemini/Voyage): _trigger:_ eval shows the local model's quality is the bottleneck
- [ ] Separate admin app: _trigger:_ admin bundle or deploy cadence actually diverges
- [ ] Ebooks / audiobooks: different delivery, licensing and VAT rules
- [ ] Used books and remainders (Mängelexemplare): the only books Buchpreisbindung lets you discount, so this is where a sale-price field would come back 🟢
- [ ] Discount codes: only on non-book items or shipping, because of Buchpreisbindung 🟢
- [ ] Wishlist / reading lists 🟢
- [ ] Series ordering ("book 3 of 7") 🟢
- [ ] Stripe Tax / real shipping rates

Product variants are no longer needed: one product per edition, grouped by `Work`, covers paperback vs hardcover (see 0.1).

---

# What NOT to add (decided: depth over breadth)

Microservices, GraphQL alongside REST, Kubernetes, a free-chatting chatbot, a custom payment flow outside Stripe, marketplace/multi-vendor, native mobile apps, a recommendation ML model trained from scratch, real-money mode, bulk-scraping Open Library through its API. Each one adds surface area without making the two core stories (smart search, correct payments) any stronger.
