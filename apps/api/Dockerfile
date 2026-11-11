# Shelfwise API image. Build from the REPO ROOT (the API needs the workspace's shared
# package and lockfile):
#
#   docker build -f apps/api/Dockerfile -t shelfwise-api .
#   docker run --rm -p 4000:4000 --env-file apps/api/.env shelfwise-api
#
# Stages: deps (install from the lockfile) → build (shared + api, then a pruned
# production copy via `pnpm deploy`) → runtime (that copy only, as a non-root user).
#
# Plain Dockerfile syntax (no BuildKit-only cache mounts), so it builds with any builder.
#
# Debian slim, not Alpine: the embedding model (Phase 12) runs on onnxruntime, which
# ships glibc binaries only.

ARG NODE_IMAGE=node:24.11.1-slim

# ── deps: every dependency the build needs, cached on the lockfile ────────────
FROM ${NODE_IMAGE} AS deps
WORKDIR /repo
ENV HUSKY=0 \
    CI=true
# Manifests first, so editing source code doesn't invalidate the install layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# pnpm at the exact version in package.json's "packageManager". (Not corepack: the one
# bundled with Node 24 can't start pnpm 12.)
RUN npm install --global --no-fund --no-audit \
      "pnpm@$(node -p "require('./package.json').packageManager.split('@')[1]")"
COPY packages/config/package.json packages/config/
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter "@shelfwise/api..." --filter "@shelfwise/config"

# ── model: the embedding model files, downloaded once and verified offline ────
# Its own stage, so this layer is only rebuilt when the model id or the download
# script changes, not on every code change. The API then never downloads at runtime
# (allowRemoteModels = false in production): no cold-start fetch on Render.
FROM deps AS model
COPY apps/api/src/embeddings/embedding-model.ts apps/api/src/embeddings/model-id.ts apps/api/src/embeddings/
COPY apps/api/scripts/download-model.ts apps/api/scripts/
RUN cd apps/api && node scripts/download-model.ts

# ── build: compile shared + api, then a self-contained production folder ─────
FROM deps AS build
COPY packages/config packages/config
COPY packages/shared packages/shared
COPY apps/api apps/api
# The Prisma client is generated code (gitignored), so it is made here, before the API is
# compiled; `prisma generate` needs no database.
RUN pnpm --filter @shelfwise/shared build \
 && pnpm --filter @shelfwise/api db:generate \
 && pnpm --filter @shelfwise/api build
# Only production dependencies and the files in package.json's "files" (dist), with
# @shelfwise/shared copied in the same way.
RUN pnpm --filter @shelfwise/api deploy --prod /out \
 && rm -f /out/pnpm-lock.yaml /out/pnpm-workspace.yaml /out/dist/*.tsbuildinfo
# onnxruntime-node ships native binaries for every OS (~290 MB); keep this image's only.
RUN arch="$(node -p process.arch)" \
 && for bin in /out/node_modules/.pnpm/onnxruntime-node@*/node_modules/onnxruntime-node/bin/napi-v*; do \
      find "$bin" -mindepth 1 -maxdepth 1 ! -name linux -exec rm -rf {} + ; \
      find "$bin/linux" -mindepth 1 -maxdepth 1 ! -name "$arch" -exec rm -rf {} + ; \
    done \
# transformers.js also pulls in onnxruntime-web, the browser build: Node runs on
# onnxruntime-node, so its WebAssembly binaries and source maps (~100 MB) go.
 && find /out/node_modules/.pnpm/onnxruntime-web@*/node_modules/onnxruntime-web/dist \
      \( -name "*.wasm" -o -name "*.map" \) -delete

# ── migrate: applies pending migrations, then exits ───────────────────────────
# Its own target (`--target migrate`) because the runtime image has no Prisma CLI (a
# dev dependency). Runs once before every API/worker start: in Compose as the
# `migrate` service, in production as the deploy workflow's first step (Phase 21).
# Only `migrate deploy`: applies committed migration files, never generates or resets.
FROM deps AS migrate
WORKDIR /repo/apps/api
COPY apps/api/prisma.config.ts ./
COPY apps/api/prisma ./prisma
USER node
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

# ── runtime: just Node, the compiled API and its production dependencies ─────
FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production \
    PORT=4000
WORKDIR /app
# The official image's unprivileged `node` user (uid 1000) owns nothing it could rewrite.
COPY --from=build --chown=root:root /out ./
# dist/embeddings resolves ../../models to /app/models.
COPY --from=model --chown=root:root /repo/apps/api/models ./models
# Run the same RSS probe against the production dependencies and bundled model.
COPY --chown=root:root apps/api/scripts/measure-memory.ts ./scripts/measure-memory.ts
USER node
EXPOSE 4000
# No HEALTHCHECK here: the worker runs this image too and serves no HTTP. Compose checks
# /api/v1/health/ready per service; on Render set the health check path to /api/v1/health.
CMD ["node", "dist/main.js"]
