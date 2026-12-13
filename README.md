# Shelfwise

An online bookshop for English and German books, with a catalog that grows from Open Library as people browse and search. Readers can describe the book they want, keep wishlists and a bookshelf, and check out with test payments.

**Demo account**

Email: `demo@shelfwise.example`\
Password: `ShelfwiseDemo!2027`

No registration required.

## Screenshots

### Homepage

![Shelfwise homepage](docs/screenshots/homepage.webp)

### Catalog

![Book catalog with filters](docs/screenshots/catalog.webp)

### Book details

![Book details page](docs/screenshots/book-details.webp)

### Account

![Account overview](docs/screenshots/account.webp)

### Wishlist

![Wishlist](docs/screenshots/wishlist.webp)

### Bookshelf

![Bookshelf with a reading goal](docs/screenshots/bookshelf.webp)

### Checkout

![First step of checkout](docs/screenshots/checkout.webp)

### Mobile

<img src="docs/screenshots/mobile-homepage.webp" alt="Homepage on mobile" width="32%"> <img src="docs/screenshots/mobile-catalog.webp" alt="Catalog on mobile" width="32%"> <img src="docs/screenshots/mobile-book-details.webp" alt="Book details on mobile" width="32%">

### Dark mode

![Catalog in dark mode](docs/screenshots/dark-mode.webp)

## Performance

| Metric         | Desktop | Mobile |
| -------------- | ------: | -----: |
| Performance    |      99 |     87 |
| Accessibility  |      96 |     96 |
| Best Practices |      96 |     96 |
| SEO            |     100 |    100 |

Homepage (`/`), 12 December 2026: median of five Lighthouse 13.8 runs against a local production build on an Apple M6 Mac.

![Lighthouse desktop report](docs/performance/lighthouse-desktop.webp)

![Lighthouse mobile report](docs/performance/lighthouse-mobile.webp)

## Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, TanStack Query, Zustand
- **Backend:** NestJS, Prisma, BullMQ, Socket.IO, Stripe, Transformers.js
- **Database:** PostgreSQL with pgvector, Redis
- **Testing:** Vitest, Playwright, axe, Supertest, MSW
- **Deployment:** Configured for Vercel (web), Render (API), Neon and Upstash

## Getting Started

Requires macOS with Homebrew, Node.js 24 and pnpm 12.15.0.

Start Postgres (on port 5433), Redis and Mailpit:

```bash
brew install postgresql@17 pgvector redis mailpit
sed -i '' 's/^#\{0,1\}port = [0-9]*/port = 5433/' "$(brew --prefix)/var/postgresql@17/postgresql.conf"
brew services start postgresql@17
brew services start redis
brew services start mailpit
```

Install, then create the env files and database:

```bash
git clone https://github.com/HitaBeeDev/book-shop.git shelfwise
cd shelfwise
pnpm install
node scripts/setup-env.mjs
pnpm db:setup
pnpm exec turbo run build --filter=@shelfwise/api
```

Load the books and demo data. Open Library asks for a contact email with each request:

```bash
OPEN_LIBRARY_CONTACT_EMAIL=you@example.com pnpm fetch:sources
pnpm normalize
pnpm --filter @shelfwise/api model:download
pnpm --filter @shelfwise/api db:deploy
pnpm --filter @shelfwise/api db:seed
```

Run the website, API and worker:

```bash
pnpm dev
```

Open http://localhost:3000. Payments are simulated unless you add [Stripe test keys](docs/STRIPE.md).

## Note

Shelfwise is a portfolio project. Payments are test-only and order fulfilment is simulated. Book data and covers come from [Open Library](https://openlibrary.org); see [data sources and attribution](docs/DATA_SOURCES.md).
