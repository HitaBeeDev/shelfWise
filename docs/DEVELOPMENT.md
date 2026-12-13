# Local development

The setup scripts assume macOS with Homebrew, Node.js 24 and pnpm 12.15.0.

## Setup

### 1. Services

PostgreSQL runs on port 5433 so it can't be confused with another local instance. Mailpit catches outgoing email at http://localhost:8025.

```bash
brew install postgresql@17 pgvector redis mailpit
sed -i '' 's/^#\{0,1\}port = [0-9]*/port = 5433/' "$(brew --prefix)/var/postgresql@17/postgresql.conf"
brew services start postgresql@17
brew services start redis
brew services start mailpit
```

### 2. Project, env files and database

```bash
git clone https://github.com/HitaBeeDev/book-shop.git shelfwise
cd shelfwise
pnpm install
node scripts/setup-env.mjs
pnpm db:setup
pnpm exec turbo run build --filter=@shelfwise/api
```

### 3. Books, embedding model and demo data

Open Library asks for a contact address with each request. Use a real one; placeholders are rejected.

```bash
OPEN_LIBRARY_CONTACT_EMAIL="<your email>" pnpm fetch:sources
pnpm normalize
pnpm --filter @shelfwise/api model:download
pnpm --filter @shelfwise/api db:deploy
pnpm --filter @shelfwise/api db:seed
```

### 4. Run

```bash
pnpm dev
```

This applies pending migrations, then starts the web app (http://localhost:3000), the API (http://localhost:4000) and the worker.

## Demo account

Sign in with `demo@shelfwise.example` / `ShelfwiseDemo!2027`. Each sign-in creates a private copy of the account, deleted on sign-out or after 24 hours of inactivity. The other seeded accounts, including the admin, are listed in [DATABASE.md](DATABASE.md#demo-accounts).

## Configuration

The generated env files work without third-party accounts; payments then use the built-in demo provider. Every variable is described in [`apps/api/.env.example`](../apps/api/.env.example) and [`apps/web/.env.example`](../apps/web/.env.example). For Stripe test mode, see [STRIPE.md](STRIPE.md).

## Checks

| Command                                  | Covers                                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm lint`                              | ESLint, plus a 99-line limit on backend source files                                           |
| `pnpm type-check`                        | All packages                                                                                   |
| `pnpm test`                              | API and web unit tests, and that the API contract doc is current                               |
| `pnpm test:e2e`                          | API integration tests; needs the services above                                                |
| `pnpm test:scripts`                      | Seed pipeline and search labels; needs the fetched books                                       |
| `pnpm --filter @shelfwise/web test:a11y` | axe in a real browser; needs `pnpm dev` and Playwright's Chromium                              |
| `pnpm search:eval`                       | Search relevance; needs a database holding only the seed ([why](SEARCH.md#how-it-is-measured)) |

Install Chromium once with `pnpm --filter @shelfwise/web exec playwright install chromium`.

The API's unit and integration suites, run together on 13 December 2026, covered 91% of lines and 79% of branches in `apps/api/src`. The unit suite alone covers 58% of lines (`pnpm --filter @shelfwise/api test:cov`). Beyond the accessibility flows there is no browser end-to-end suite.

## Known test issues

- **Flaky integration runs.** Test files run in parallel against one database and Redis, so a full run sometimes fails one to three tests that pass on their own. On 13 December 2026 this affected 5 of 11 full runs. The likely fix is a separate database per test worker.
- **Seed drift.** The seed is fetched from Open Library, so a later fetch can drop or re-key a labelled book and fail `pnpm test:scripts` until the search labels are reviewed.
- **No CI.** Commit hooks lint and format staged files; everything else is run by hand.
