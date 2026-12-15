#!/usr/bin/env sh
# Vercel's build command (vercel.json). Runs from apps/web; the API is built into this
# deployment (src/app/api/v1), so its model, migrations and dist come first.
set -eu
cd ../..
if [ -z "${DATABASE_URL:-}" ]; then
  echo "No DATABASE_URL: connect Neon to this project (Vercel → Storage), then redeploy." >&2
  exit 1
fi
# Neon from the Vercel Marketplace: migrations need the direct (unpooled) connection.
export DIRECT_DATABASE_URL="${DIRECT_DATABASE_URL:-${DATABASE_URL_UNPOOLED:-}}"
pnpm --filter @shelfwise/api db:generate
pnpm --filter @shelfwise/api db:deploy
pnpm --filter @shelfwise/api model:download
# Builds @shelfwise/shared and @shelfwise/api first (turbo ^build), then the website.
pnpm turbo run build --filter=@shelfwise/web
# The homepage shelves are Open Library books the seed can't link (D11): fill them while
# they're empty. A failure only warns; the site works without them.
pnpm --filter @shelfwise/api collections:sync --if-empty ||
  echo "Collection sync failed: the homepage shelves stay empty until the next deploy." >&2
