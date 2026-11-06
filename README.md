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
| Local services    | Docker Compose: Postgres 17 + pgvector, Redis, Mailpit                   |

The shop UI is complete against a mock API; the real API is being built phase by phase.

## Run locally in 5 minutes

### 1. Prerequisites

- **Node.js 24** (`node --version` → `v24.x`)
- **pnpm 12.15.0**: `npm install --global pnpm@12.15.0`
  (Corepack can't start pnpm 12 with Node 24, so install it with npm.)
- **Docker** with Compose v2, running (Docker Desktop, or `colima start`). Only needed for
  the full stack in step 4, not for the website on its own.

### 2. Clone and install

```bash
git clone https://github.com/HitaBeeDev/book-shop.git shelfwise
cd shelfwise
pnpm install
```

### 3. The website, on the mock API (no Docker)

```bash
pnpm dev:mock
```

Open **http://localhost:3000**. Everything works against an in-memory mock API (port 4010) with ~60 books, search, cart, checkout and the admin panel:

| Account  | Email                   | Password           |
| -------- | ----------------------- | ------------------ |
| Customer | `reader@shelfwise.test` | `shelfwise-reader` |
| Admin    | `admin@shelfwise.test`  | `shelfwise-admin`  |

The admin panel is at **http://localhost:3000/admin**; a fake order arrives in the live
feed every 10 seconds. The toolbar in the corner simulates slow, failing or empty APIs.
Payments are simulated: card `4242 4242 4242 4242` pays, `4000 0000 0000 9995` or an
email starting with `decline` fails.

### 4. The full stack (web + API + Postgres, Redis, Mailpit)

```bash
pnpm dev
```

On the first run this creates `apps/api/.env` and `apps/web/.env.local` from the
examples, then starts the Docker services, waits until they're healthy, and starts the
apps:

| What            | Where                                        |
| --------------- | -------------------------------------------- |
| Website         | http://localhost:3000                        |
| API             | http://localhost:4000                        |
| API docs        | http://localhost:4000/docs                   |
| Mailpit (email) | http://localhost:8025                        |
| Postgres        | `localhost:5432` (`shelfwise` / `shelfwise`) |
| Redis           | `localhost:6379`                             |

Until the real API serves the catalog, the website's book sections show errors here; use
`pnpm dev:mock` for the website.

## Demo accounts

Sign in with these on the mock API (`pnpm dev:mock`) and on a seeded local database
(`pnpm db:reset`, or `pnpm --filter @shelfwise/api db:seed`):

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
| `pnpm dev:mock`                               | Website on the mock API (no Docker)                                                      |
| `pnpm dev`                                    | Docker services + web + API                                                              |
| `pnpm infra:up` / `pnpm infra:down`           | Only the Docker services                                                                 |
| `pnpm infra:reset`                            | Delete the local database and Redis data                                                 |
| `pnpm stack:up` / `pnpm stack:down`           | Everything in containers, API and worker included                                        |
| `pnpm test` · `pnpm lint` · `pnpm type-check` | Checks for every package                                                                 |
| `pnpm --filter @shelfwise/api model:download` | The embedding model for local search (~130 MB)                                           |
| `pnpm stripe:listen`                          | Stripe webhooks to the local API, see [docs/STRIPE.md](docs/STRIPE.md)                   |
| `pnpm --filter @shelfwise/api db:deploy`      | Create or update the local database tables, see [docs/DATABASE.md](docs/DATABASE.md)     |
| `pnpm db:reset`                               | Wipe the **local** database, rerun all migrations and reseed it (refuses any other host) |

## When something doesn't start

| Symptom                                           | Fix                                                                                                                                     |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `failed to connect to the docker API`             | Docker isn't running: start Docker Desktop or `colima start`                                                                            |
| `port is already allocated` / `EADDRINUSE`        | Another app uses the port. Stop it, or move a Docker port: `POSTGRES_PORT=5433 pnpm dev` (and update `DATABASE_URL` in `apps/api/.env`) |
| `ERR_PNPM_BAD_PM_VERSION` or a pnpm version error | Install the pinned version: `npm install --global pnpm@12.15.0`                                                                         |
| `Unsupported engine` for Node                     | Use Node 24 (e.g. `nvm install 24`)                                                                                                     |

## More

- [docs/API_CONTRACT.md](docs/API_CONTRACT.md): every endpoint, generated from `packages/shared`
- [docs/DECISIONS.md](docs/DECISIONS.md): why things are built the way they are
- [docs/DESIGN.md](docs/DESIGN.md): the visual design
- [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md): where the catalog data comes from, terms and attribution
- [docs/DATABASE.md](docs/DATABASE.md): schema changes and migrations (never `db push`)
- [docs/STRIPE.md](docs/STRIPE.md): local payments and webhooks
