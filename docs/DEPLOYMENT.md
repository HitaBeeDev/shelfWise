# API deployment and memory gate

`render.yaml` defines the API on Render's free plan in Frankfurt, on Render's **Node
runtime**. The build command installs the pinned pnpm with npm
(Corepack can't start pnpm 12 on Node 24), runs `pnpm install --frozen-lockfile`, builds
`@shelfwise/api` through Turbo (which builds `@shelfwise/shared` and generates the
Prisma client first), and downloads the embedding model into `apps/api/models`, so the
API never fetches it at runtime. The start command is plain `node dist/main.js` in
`apps/api`, without a pnpm wrapper process. Node comes from `.nvmrc`; `/api/v1/health` is
the liveness check. Import the repository as a Blueprint and supply `WEB_ORIGIN`,
`REVALIDATE_SECRET` and `INTERNAL_API_SECRET` (each the same value as on Vercel),
`TRUST_PROXY_HOPS` (see "Rate limits" below), `DATABASE_URL`, `REDIS_URL`,
`SMTP_HOST`, and `SMTP_PORT` through Render's secret
environment settings. Never commit their values. Automatic deploys are disabled
until the deployment workflow exists.

Apply committed migrations against the managed database before serving data (see
[DATABASE.md](DATABASE.md)): `pnpm --filter @shelfwise/api db:deploy` with Neon's direct
URL, as its own step, never inside the start command.
After deployment, verify `/api/v1/health` and `/api/v1/health/ready`; the latter
must report both Postgres and Redis up. Liveness alone does not establish readiness.

## Redis (Upstash): eviction must be off

BullMQ (the worker's queues: captures, emails, alerts) requires the `noeviction` policy.
With eviction on, a full Redis deletes keys, including waiting jobs and their locks, and
a capture or an email disappears without an error. In the Upstash console, keep the
database's **Eviction** setting **off** (that is `noeviction`).

The search cache shares this Redis, which is safe under `noeviction` only because every
cache key expires (`apps/api/src/redis/redis-ttl.spec.ts` fails on a key without a TTL).
A cache key without one would slowly fill Redis, and a full `noeviction` Redis refuses
new queue jobs.

The API and the worker read the policy on start (`INFO memory`): the logs say
`Eviction policy noeviction: safe for the queues`, an error naming the policy if it
evicts, or a warning if the provider doesn't report it (then check the console by hand).
Check those lines after the first deploy.

## Redis (Upstash): the command quota

Upstash's free tier counts commands: **500 000 a month** (since March 2025; it was
10 000 a day before). BullMQ workers poll Redis even when nothing happens, so the worker
is tuned for that (CHECKLIST 15):

- Every worker: `drainDelay` 300 s (an idle worker asks again every 5 min, not 5 s; a
  new job still starts at once) and `stalledInterval` 5 min (a job lost in a crash or a
  deploy is picked up again within ~5 min). `WORKER_POLLING` in
  `apps/api/src/queues/queues.ts`; `job-policy.spec.ts` fails on a worker without it.
- The repeatable sweeps (order expiry every 15 min, stuck captures and the inventory
  sweep hourly, the nightly purges) run on timers in the worker (`SweepScheduler`), not
  as BullMQ job schedulers: a scheduler keeps a delayed job, and BullMQ then re-polls
  that queue every 10 s whatever `drainDelay` says. The worker removes the old
  schedulers from Redis on start.

Measured idle on the local Redis with `redis-cli monitor` (top-level commands, not the
ones inside BullMQ's Lua scripts): **~100 a minute before** (~4.3 M a month),
**24 in 11 minutes after** (~2 a minute, ~94 000 a month). Jobs, the search cache and
`/health/ready` come on top.

The rate limiter adds **1 command per API request** (an EVALSHA), except the Stripe
webhook, the health checks and the web server's cached reads. 10 000 limited requests a
day is ~300 000 a month: at real traffic it outweighs the idle worker.

Watch **Usage** in the Upstash console during the first weeks. If the month heads past
the quota, the next levers are fewer worker queues (one worker for several queues), a
longer `drainDelay`, or a paid plan (pay-as-you-go is $0.20 per 100 000 commands).

## Redis down: what still works

Redis (Upstash) going away must not take the shop with it (CHECKLIST 16). With Redis
unreachable, measured locally (`apps/api/test/redis-down.e2e-spec.ts`):

| Part                                                     | While Redis is down                                                                                                                                      |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog, book pages, similar, search                     | Served from Postgres, uncached: 8–80 ms locally, no error shown                                                                                          |
| Cart and checkout                                        | Work (they never needed Redis)                                                                                                                           |
| Rate limits                                              | Off: every request is let through, one warning per outage                                                                                                |
| Cache invalidation after edits and sales                 | Skipped with a warning; cached entries can be stale after Redis returns, up to their TTL (≤ 10 min catalog, 1 min search)                                |
| Queued work (emails, captures, stock checks, embeddings) | Not queued: fails within 2 s (`PRODUCER_TIMEOUT_MS`), and the caller logs it, rolls back, or leaves it to a sweep (captures: the stale-AUTHORIZED sweep) |
| Sign-in sessions (Phase 10)                              | Fail: auth is closed without Redis (503)                                                                                                                 |
| `/health/ready`                                          | 503 naming Redis; `/health` (liveness) stays 200, so Render doesn't restart the API                                                                      |

How: the cache and the rate limiter check `RedisService.isReady` and skip Redis while it is
disconnected. Before this, every command waited for the next reconnect attempt (up to
5 s), and a page took 3–29 s. Queue producers go through `addWhenReachable`, which checks
the connection before handing BullMQ the job (BullMQ alone waits for Redis forever, and a
webhook hung with it). In the logs: `Redis Unreachable, retrying in the background` once,
the rate limiter's and the stock checks' warnings, and `errors` in the cache counter line.

## Rate limits: the client IP

The API limits requests per client IP (`apps/api/src/rate-limit`, CHECKLIST 16): auth
10, search 30, checkout 5, everything else 120 a minute per route. On Render the request
arrives through Render's proxy, so `req.ip` is the proxy unless Express trusts it:
`TRUST_PROXY_HOPS` is how many proxies to trust, counted from the right of
`X-Forwarded-For`.

Render **appends** the client's IP to whatever `X-Forwarded-For` the client sent instead
of replacing it, so the left-most entry can be anything the client wrote. Never trust
more hops than there are:

- too few (0): every visitor shares one budget, the proxy's, and the shop locks up at
  120 requests a minute in total;
- too many: the limiter reads an entry the client can set, and a script changes it on
  every request to get unlimited budgets.

Start with `TRUST_PROXY_HOPS=1` (Render's proxy appends the client as the last entry).
After deploying, check it with search, the tightest public limit:

```sh
API=https://<api-host>/api/v1
# 1. Spoofing is ignored: 31 requests with a new fake IP each → the last answers 429.
for i in $(seq 1 31); do curl -s -o /dev/null -w "%{http_code} " -H "X-Forwarded-For: 10.0.0.$i" "$API/search"; done
# 2. Visitors are told apart: from a second network (phone hotspot), right after,
#    `curl -s -o /dev/null -w "%{http_code}" "$API/search"` → 400, not 429.
```

If step 1 never reaches 429, lower the value. If step 2 answers 429, Render added a hop
(raise it by one and repeat both steps).

The web app's server reads the catalog from a few Vercel IPs, so it sends
`INTERNAL_API_SECRET` (set it on Vercel and Render, same value): its cached reads skip
the limits, and its uncached search forwards the visitor's IP (`x-client-ip`, accepted
only with the secret), which is limited as usual. If the API is later proxied through
Next.js rewrites (CHECKLIST 10.3, the cookie decision), browser calls arrive from Vercel
too and need the same forwarding.

## Reproduce the memory gate

```sh
pnpm --filter @shelfwise/api build
pnpm --filter @shelfwise/api memory:check
```

This runs on your machine. The Linux number that decides the budget now comes from
Render itself: deploy, then read the service's memory metric while the model is loaded
(the probe's queries can be replayed against the deployed API).

The probe boots the compiled Nest application with production dependencies, serves
200 liveness requests and Swagger, loads the bundled quantized multilingual ONNX
model offline, then runs a first query, 20 concurrent queries, a long book
description, and 100 further queries. It reports RSS, heap, external memory, and
the OS peak RSS (including transient allocations). All memory values use MiB.
It exits 1 above a conservative 360 MiB budget, reserving 152 MiB for remaining
features and traffic. A process killed by a hard memory limit may exit 137
without printing the table; check for an out-of-memory kill before attributing the
failure.

BullMQ processors are not implemented yet. The probe does not connect to Postgres
or Redis and cannot certify their connection pools or a future worker. Rerun with
real dependencies and jobs when those features land. Do not interpret a successful
skeleton deployment as evidence that the model fits: `main.js` does not load it yet.

## Measurements (2026-11-07)

macOS ARM64, Node v24.3.0: the initial probe peaked at **635 MiB**. After adding
response-body consumption and HTTP status checks, the repeat peaked at **607 MiB**:
201 MiB listening, 222 MiB after HTTP traffic, 580 MiB after model loading,
381 MiB after the final GC. Both fail the budget, and the startup peak exceeds
the free instance limit before any worker exists. These are local macOS results,
not Render measurements; Linux and Render metrics must be recorded separately.

Historical (2026-11-07): the same compiled API and model, measured on Linux ARM64, Node
v24.11.1, under a
**512 MiB hard limit with swap disabled**:

| Stage                         | RSS (MiB) |
| ----------------------------- | --------: |
| API listening                 |       164 |
| After HTTP traffic            |       176 |
| Model loaded                  |       481 |
| First query                   |       482 |
| 20 concurrent queries         |       483 |
| Long book description         |       501 |
| After 100 more queries and GC |       503 |
| OS peak                       |   **504** |

The probe completed but exited 1 because it exceeded the 360 MiB budget.
Only **8 MiB** remains below the hard limit: insufficient headroom for the future
worker, live database/Redis clients, or larger traffic bursts. The local Linux VM
is ARM64; this is not a measurement of Render's host architecture or its total
instance memory accounting. The Node runtime runs the same compiled code and model, so
expect similar numbers until Render's metric says otherwise.

Keep the checklist item partial until the service is deployed and its model-loaded
memory is verified on Render. If it exceeds the limit, reducing the embedding
memory footprint or moving inference is necessary; splitting BullMQ alone cannot
fix a baseline that already exceeds the limit.

Provider references: [Blueprint specification](https://render.com/docs/blueprint-spec),
[compute plans](https://render.com/docs/compute-plans),
[free instance limits](https://render.com/docs/free).
