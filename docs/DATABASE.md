# Database and migrations

Postgres 17 with pgvector (Neon in production; locally Homebrew's `postgresql@17` + `pgvector` on port 5433, see the README), managed with Prisma 7.
The schema is `apps/api/prisma/schema.prisma`; the migrations are
`apps/api/prisma/migrations/`. Run the commands below from the repo root.

## In the API

`PrismaService` (`apps/api/src/prisma/`) is the API's one database client: a global
singleton any module injects. It uses Prisma 7's Postgres driver adapter with the
validated `DATABASE_URL`, connects on the first query (not at boot, so a briefly
unreachable database doesn't crash-loop a deploy), and disconnects on shutdown, so the
process exits as soon as the HTTP server has closed.

The client is generated code in `apps/api/src/generated/` (gitignored). Turbo runs
`db:generate` before the API's build, type-check, lint, tests and dev server (Render's
build command runs the same Turbo build); `prisma generate` needs no database.

## The rules

1. **Every schema change is a named migration.** The migration files are the only way
   the database changes, and they are applied in the same order everywhere: your
   machine, CI, Neon.
2. **Never `prisma db push`, least of all against Neon.** `db push` changes the database
   to match the schema without writing a migration. The change exists nowhere in git,
   the next `migrate deploy` doesn't know about it, and `db push` silently drops what
   the schema doesn't describe (our generated `tsvector` column, CHECK constraints).
3. **Never `prisma migrate dev` against Neon either.** It may offer to reset the
   database. Neon only ever gets `prisma migrate deploy`, from CI.
4. **Read every migration before applying it.** Prisma doesn't know about our raw SQL,
   so any `DROP` you didn't write yourself is a bug: fix the schema, not the migration.

## Changing the schema

```sh
# 1. Edit apps/api/prisma/schema.prisma

# 2. Write the migration to a file, without applying it. Name it after what it does.
pnpm --filter @shelfwise/api db:migrate --name add_wishlist

# 3. Read apps/api/prisma/migrations/<timestamp>_add_wishlist/migration.sql.
#    Add any raw SQL Prisma can't express (generated columns, CHECK constraints).

# 4. Apply it locally and regenerate the client.
pnpm --filter @shelfwise/api db:migrate:apply
pnpm --filter @shelfwise/api db:generate

# 5. Commit the schema and the migration folder together.
```

## Migrations run before the API starts

Pending migrations are always applied with `prisma migrate deploy` before the API or
worker starts. It only runs committed migration files; it never generates, resets or
asks anything, so it is safe to run on every start.

| Where                 | How                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`            | Runs `pnpm --filter @shelfwise/api db:deploy` before the apps start, so a fresh clone (after `pnpm db:setup`) or `pnpm db:reset` just works                                          |
| Production (Phase 21) | First step of the deploy workflow on `main`, before the API and worker deploy (`pnpm --filter @shelfwise/api db:deploy` with Neon's direct URL); a failed migration stops the deploy |

Render's Node build installs dev dependencies, so the Prisma CLI is available there too;
migrations still run as their own deploy step, not inside the API's start command.

### Local database setup

`pnpm db:setup` (`scripts/setup-db.mjs`) creates the `shelfwise` role (with `CREATEDB`,
for Prisma's shadow database), the `shelfwise` database and the `vector` and `pg_trgm`
extensions on the local Postgres 17 at `localhost:5433`, as your macOS user (Homebrew's
superuser). pgvector isn't a trusted extension, and `pnpm db:reset` drops the `public`
schema together with it, so the local `shelfwise` role is a superuser: the first
migration's `CREATE EXTENSION IF NOT EXISTS vector` can then recreate it. Safe to rerun; it refuses
any non-local host. Port 5433, not 5432, so another Postgres on the default port can't
answer instead (that silently happened with a Homebrew Postgres 16 on 5432).

### Neon: direct URL for migrations

Neon gives two connection strings. The app uses the **pooled** one (`DATABASE_URL`).
Migrations need the **direct** one (`DIRECT_DATABASE_URL`): the pooler runs in
transaction mode and can't hold the session-level lock `migrate deploy` takes.
`prisma.config.ts` uses `DIRECT_DATABASE_URL` when it is set and falls back to
`DATABASE_URL` otherwise, which is what happens locally.

## Starting over locally

```sh
pnpm db:reset   # drop everything, reapply all migrations, reseed (~15 s)
```

`apps/api/scripts/db-reset.ts` runs `prisma migrate reset --force` and then `prisma db
seed` (Prisma 7's reset no longer seeds by itself). It **only runs against the local
database** (`localhost`, `127.0.0.1` or `::1`) and
never with `NODE_ENV=production`: any other host, Neon included, is refused before
anything happens. It needs `data/raw/normalized/books.json` (see Seeding).

Prisma itself also blocks this command when an AI coding agent runs it, until you
explicitly agree; that is expected.

## Seeding

```sh
pnpm fetch:sources && pnpm normalize        # repo root, once: data/raw/normalized/books.json
pnpm --filter @shelfwise/api db:seed        # prisma db seed → apps/api/prisma/seed.ts
```

`apps/api/prisma/seed.ts` writes, in order: the genre tree → authors → works → book series
(hand-checked in `prisma/seed/series.ts`, refreshed every run) → editions
(with their author credits, `authorNames` in the same transaction, and Open Library
cover ids) → book embeddings → users (1 admin, 50 customers) → 160 demo orders → ~100 demo reviews, then
every product's `ratingAvg` / `ratingCount` from all reviews in the database. It runs with plain
`node` (the generated client is TypeScript Node can load directly).

- **Idempotent:** every row is upserted by its natural key (slug or Open Library key,
  ISBN, email, order number). Running it twice leaves every table identical, ids
  included. Slugs are only set when a row is created, so a rerun never moves a URL.
- **Deterministic:** customers and orders come from Faker with a fixed seed
  (`prisma/seed/demo-data.ts`). Order dates count back from the day it runs, so the
  dashboard's "today / 7 days / 30 days" always has data.
- **Demo orders** use numbers `SW-YYYY-9xxxxx`; real checkouts count up from `000001`.
  Each run replaces the demo orders it no longer generates (the year in the number
  follows the dates), and never touches other orders.
- **Embeddings are computed locally**, on the machine running the seed, with the same
  model and `buildBookDocument()` (`src/embeddings/`) the API uses, and written to
  `product_embeddings` with raw SQL. A book is re-embedded only when its document's
  hash or the model changed, and the model isn't even loaded when nothing did (a rerun
  takes ~3 s; the first run ~15 s for ~370 books). The deployed API never bulk-embeds:
  it embeds search queries and single edited books only. To seed Neon, run the seed
  from your machine with Neon's `DATABASE_URL`. `SEED_SKIP_EMBEDDINGS=1` skips this
  step for a quick catalog-only seed.
- **Demo reviews** (`prisma/seed/reviews.ts`) come from 32 hand-written templates, never
  Faker text, in English and German. Each template only says things true of its genre
  group (a twist for crime, worldbuilding for fantasy, clear explanations for
  nonfiction), and German editions get German reviews. Most come from customers who
  received the book in a demo order; `verifiedPurchase` is true exactly then.
- **Demo people** use `@example.com` addresses, so no seeded email can reach a real inbox,
  and have no passwords. Demo people this run no longer generates are removed (only
  seeded customers use `example.com`). The demo accounts are below.

## Demo accounts

| Role     | Email                    | Password             |
| -------- | ------------------------ | -------------------- |
| Customer | `reader@shelfwise.test`  | `shelfwise-reader`   |
| Admin    | `admin@shelfwise.test`   | `shelfwise-admin`    |
| Guest    | `demo@shelfwise.example` | `ShelfwiseDemo!2027` |

One definition, `DEMO_ACCOUNTS` in `@shelfwise/shared`, used by both the web app's mock
API and the real seed, so signing in works the same against both. `.test` is a reserved
domain: no email to these addresses can reach anyone. The demo customer (Rosa Reader)
is the first seeded customer, so it has demo orders and reviews.

**Demo environments only.** The passwords are public, so the seed hashes them (argon2id,
`@node-rs/argon2`, the hashing the auth phase uses) only when
`demoAccountsEnabled()` (`apps/api/prisma/seed/demo-accounts.ts`) says so:

- the local database: on (`SEED_DEMO_ACCOUNTS=false` turns it off);
- any other database (Neon): **off**, unless the deployment sets
  `SEED_DEMO_ACCOUNTS=true`, which only the public demo should.

When off, the seed removes the accounts' passwords, so they can't sign in. A rerun keeps
an existing hash that still matches, so seeding twice changes nothing.

**The guest account is only a template.** Signing in with it, or with "Try the demo",
creates a separate customer row (`users.demo_expires_at`) filled with its own copy of the
demo data (`apps/api/src/modules/demo`), so visitors never share anything. It is deleted on
sign-out or after 24 hours without activity (`purge-demo-visitors`, every 30 minutes, needs
the worker). Their orders are marked `orders.is_demo`: they hold no stock and stay out of
bestsellers, admin figures and admin lists. No email is sent to a demo address.

In a database that is already seeded, `pnpm --filter @shelfwise/api db:seed:demo` adds the
template without touching anything else.

⚠ On the public demo, anyone can sign in as the admin. Admin actions there need to be
safe for strangers (or reset regularly) before the demo goes live.

## What Prisma can't see

These live in hand-written SQL inside migrations. Each is declared in the schema so
Prisma doesn't try to drop it:

| Object                                          | Where                   | How it's protected                                                    |
| ----------------------------------------------- | ----------------------- | --------------------------------------------------------------------- |
| `vector` and `pg_trgm` extensions               | `init`                  | `extensions = [vector, pg_trgm]` in the datasource                    |
| `product_embeddings.embedding vector(384)`      | `init`                  | `Unsupported("vector(384)")`; read and written with raw SQL only      |
| `products.search_vector` (generated `tsvector`) | `product_search_vector` | `Unsupported("tsvector")? @default(dbgenerated())` plus its GIN index |
| `shelfwise_text_array_to_string()` function     | `product_search_vector` | Prisma ignores functions                                              |
| CHECK constraints                               | `check_constraints`     | Prisma ignores CHECK constraints                                      |

Changing the `search_vector` expression or a CHECK constraint needs a new hand-written
migration: Prisma won't notice the difference.

There is deliberately no vector index ([DECISIONS.md](DECISIONS.md) D7).

## Checking for drift

To compare the live local database with the schema (prints the SQL Prisma would run;
it should say "This is an empty migration"):

```sh
cd apps/api && npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script
```

`apps/api/src/migrations.spec.ts` also checks that every migration folder has a proper
name and real SQL, and that no package script runs `db push`.
