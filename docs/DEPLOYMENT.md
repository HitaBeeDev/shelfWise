# API deployment and memory gate

`render.yaml` defines the API on Render's free plan in Frankfurt, on Render's **Node
runtime**. The build command installs the pinned pnpm with npm
(Corepack can't start pnpm 12 on Node 24), runs `pnpm install --frozen-lockfile`, builds
`@shelfwise/api` through Turbo (which builds `@shelfwise/shared` and generates the
Prisma client first), and downloads the embedding model into `apps/api/models`, so the
API never fetches it at runtime. The start command is plain `node dist/main.js` in
`apps/api`, without a pnpm wrapper process. Node comes from `.nvmrc`; `/api/v1/health` is
the liveness check. Import the repository as a Blueprint and supply `WEB_ORIGIN`,
`REVALIDATE_SECRET` (the same value as on Vercel), `DATABASE_URL`, `REDIS_URL`,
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

Watch **Usage** in the Upstash console during the first weeks. If the month heads past
the quota, the next levers are fewer worker queues (one worker for several queues), a
longer `drainDelay`, or a paid plan (pay-as-you-go is $0.20 per 100 000 commands).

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
