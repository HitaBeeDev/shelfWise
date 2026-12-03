# Shelfwise

An online bookshop for English and German books, with an admin panel and a smart search
that understands requests like _"a cozy mystery set in winter under €15"_ or _"ein
spannender Krimi unter 12 Euro"_ and answers with real, in-stock books.

A portfolio project. The engineering core is **hybrid search** (pgvector + full-text +
hard filters) and **correct money and stock handling** (authorise → reserve stock →
capture, idempotent Stripe webhooks, no overselling).

| Part              | Stack                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| `apps/web`        | Next.js (App Router), React, TypeScript, Tailwind CSS v4, TanStack Query |
| `apps/api`        | NestJS, Prisma, PostgreSQL + pgvector, Redis, BullMQ, Socket.IO          |
| `packages/shared` | Zod schemas and the API contract both apps are typed from                |
| Local services    | Homebrew: Postgres 17 + pgvector (port 5433), Redis, Mailpit             |

The website runs against the real API end to end. MSW mocks of the API remain for the website's tests only.

## Run locally

### 1. Prerequisites

- **Node.js 24** (`node --version` → `v24.x`)
- **pnpm 12.15.0**: `npm install --global pnpm@12.15.0`
  (Corepack can't start pnpm 12 with Node 24, so install it with npm.)
- Postgres, Redis and Mailpit, on macOS with [Homebrew](https://brew.sh):

  ```bash
  brew install postgresql@17 pgvector redis mailpit
  # Postgres 17 on port 5433, so it can't clash with another Postgres on 5432
  sed -i '' 's/^#\{0,1\}port = [0-9]*/port = 5433/' "$(brew --prefix)/var/postgresql@17/postgresql.conf"
  brew services start postgresql@17 && brew services start redis && brew services start mailpit
  ```

  pgvector from Homebrew needs Postgres 17 or newer (the version production runs on Neon).

### 2. Clone and install

```bash
git clone https://github.com/HitaBeeDev/book-shop.git shelfwise
cd shelfwise
pnpm install
```

### 3. Data, once

```bash
node scripts/setup-env.mjs                     # apps/api/.env + apps/web/.env.local from the examples
pnpm db:setup                                  # the shelfwise role and database, with the vector + pg_trgm extensions
OPEN_LIBRARY_CONTACT_EMAIL=<your email> pnpm fetch:sources   # the starting shelf from Open Library (~45 requests, cached in data/raw)
pnpm normalize                                 # → data/raw/normalized/books.json
pnpm --filter @shelfwise/api model:download    # the embedding model for search (~130 MB)
pnpm db:reset                                  # tables, then books, embeddings, demo accounts and orders
```

Open Library asks for a contact email in the User-Agent; it is only read from the
environment ([docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)). Put it in `apps/api/.env`
as `OPEN_LIBRARY_CONTACT_EMAIL` too: the running shop discovers books from Open Library
live ([docs/DECISIONS.md](docs/DECISIONS.md) D11), and identified requests may go 3 per
second instead of 1. The seed is only the starting shelf: browsing a genre or searching
fetches more, a page at a time, and nothing is downloaded in bulk.
`OPEN_LIBRARY_LIVE=false` serves only the books already in the database.
After `pnpm db:reset`, run `pnpm collections:sync` to fill the homepage collections: most
of their books come from Open Library, not from the seed. It rebuilds the API, so restart
`pnpm dev` afterwards if the API stops answering (the dev server runs from the same
`dist/`).

### 4. Run it

```bash
pnpm dev
```

On the first run this creates `apps/api/.env` and `apps/web/.env.local` from the
examples, applies pending database migrations, and starts the website, the API and the
background worker (BullMQ jobs: payment captures, order expiry, daily clean-ups; it
restarts whenever the API's build changes). Postgres, Redis and Mailpit must be running
(step 1):

| What            | Where                                        |
| --------------- | -------------------------------------------- |
| Website         | http://localhost:3000                        |
| API             | http://localhost:4000                        |
| API docs        | http://localhost:4000/docs                   |
| Mailpit (email) | http://localhost:8025                        |
| Postgres        | `localhost:5433` (`shelfwise` / `shelfwise`) |
| Redis           | `localhost:6379`                             |

## Demo accounts

Sign in with these on a seeded local database (`pnpm db:reset`, or
`pnpm --filter @shelfwise/api db:seed`). The admin panel is at
**http://localhost:3000/admin**:

| Role     | Email                   | Password           |
| -------- | ----------------------- | ------------------ |
| Customer | `reader@shelfwise.test` | `shelfwise-reader` |
| Admin    | `admin@shelfwise.test`  | `shelfwise-admin`  |

The customer has order history and reviews. These passwords are public on purpose, so
they only work where that is intended: the seed gives the accounts a password only on
the local database or when `SEED_DEMO_ACCOUNTS=true` (the public demo deployment).
Details: [docs/DATABASE.md](docs/DATABASE.md#demo-accounts).

## Everyday commands

| Command                                       | What it does                                                                             |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`                                    | Migrations + web + API + worker (Postgres, Redis, Mailpit must be running)               |
| `pnpm db:setup`                               | Once: create the local `shelfwise` role, database and extensions on port 5433            |
| `brew services start\|stop postgresql@17`     | Start or stop the local Postgres (same for `redis` and `mailpit`)                        |
| `pnpm test` · `pnpm lint` · `pnpm type-check` | Checks for every package                                                                 |
| `pnpm --filter @shelfwise/api model:download` | The embedding model for local search (~130 MB)                                           |
| `pnpm stripe:listen`                          | Stripe webhooks to the local API, see [docs/STRIPE.md](docs/STRIPE.md)                   |
| `pnpm --filter @shelfwise/api db:deploy`      | Create or update the local database tables, see [docs/DATABASE.md](docs/DATABASE.md)     |
| `pnpm db:reset`                               | Wipe the **local** database, rerun all migrations and reseed it (refuses any other host) |

## When something doesn't start

| Symptom                                           | Fix                                                                                                                         |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `Can't reach database server at localhost:5433`   | Postgres 17 isn't running: `brew services start postgresql@17`, and check `port = 5433` in its `postgresql.conf`            |
| `role "shelfwise" does not exist`                 | Run `pnpm db:setup` once. If it still appears, `DATABASE_URL` points at another Postgres (port 5432?): use `localhost:5433` |
| `type "vector" does not exist`                    | pgvector is missing: `brew install pgvector`, then `pnpm db:setup`                                                          |
| `ECONNREFUSED 127.0.0.1:6379` / `:1025`           | Redis or Mailpit isn't running: `brew services start redis` / `brew services start mailpit`                                 |
| `EADDRINUSE`                                      | Another app uses the port (3000, 4000, 6379, 1025): stop it                                                                 |
| `ERR_PNPM_BAD_PM_VERSION` or a pnpm version error | Install the pinned version: `npm install --global pnpm@12.15.0`                                                             |
| `Unsupported engine` for Node                     | Use Node 24 (e.g. `nvm install 24`)                                                                                         |

## More

- [docs/API_CONTRACT.md](docs/API_CONTRACT.md): every endpoint, generated from `packages/shared`
- [docs/DECISIONS.md](docs/DECISIONS.md): why things are built the way they are
- [docs/DESIGN.md](docs/DESIGN.md): the visual design
- [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md): where the catalog data comes from, terms and attribution
- [docs/DATABASE.md](docs/DATABASE.md): schema changes and migrations (never `db push`)
- [docs/STRIPE.md](docs/STRIPE.md): local payments and webhooks
