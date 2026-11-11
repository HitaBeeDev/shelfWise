# API deployment and memory gate

`render.yaml` defines the Docker API skeleton on Render's free plan in Frankfurt.
It uses the repository root as its build context and `/api/v1/health` as its
liveness check. Import the repository as a Blueprint and supply `WEB_ORIGIN`,
`REVALIDATE_SECRET` (the same value as on Vercel), `DATABASE_URL`, `REDIS_URL`,
`SMTP_HOST`, and `SMTP_PORT` through Render's secret
environment settings. Never commit their values. Automatic deploys are disabled
until the deployment workflow exists.

Apply committed migrations against the managed database before serving data (see
[DATABASE.md](DATABASE.md)). The runtime image intentionally has no Prisma CLI.
After deployment, verify `/api/v1/health` and `/api/v1/health/ready`; the latter
must report both Postgres and Redis up. Liveness alone does not establish readiness.

## Reproduce the memory gate

```sh
pnpm --filter @shelfwise/api build
pnpm --filter @shelfwise/api memory:check
docker build -f apps/api/Dockerfile -t shelfwise-api:memory .
docker run --rm --memory=512m --memory-swap=512m shelfwise-api:memory \
  node --expose-gc scripts/measure-memory.ts
```

The probe boots the compiled Nest application with production dependencies, serves
200 liveness requests and Swagger, loads the bundled quantized multilingual ONNX
model offline, then runs a first query, 20 concurrent queries, a long book
description, and 100 further queries. It reports RSS, heap, external memory, and
the OS peak RSS (including transient allocations). All memory values use MiB.
It exits 1 above a conservative 360 MiB budget, reserving 152 MiB for remaining
features and traffic. A container killed by the hard memory limit may exit 137
without printing the table; inspect its OOM state before attributing the failure.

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

The production Docker image also built successfully (including its offline model
verification). On Linux ARM64, Node v24.11.1, under a **512 MiB hard limit with
swap disabled**, the updated probe returned:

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

The container completed but exited 1 because it exceeded the 360 MiB budget.
Only **8 MiB** remains below the hard limit: insufficient headroom for the future
worker, live database/Redis clients, or larger traffic bursts. The local Linux VM
is ARM64; this is not a measurement of Render's host architecture or its total
instance memory accounting. The latest probe was mounted read-only into the image
for this run, since it changed after the build context was captured.

Keep the checklist item partial until the service is deployed and its model-loaded
memory is verified on Render. If it exceeds the limit, reducing the embedding
memory footprint or moving inference is necessary; splitting BullMQ alone cannot
fix a baseline that already exceeds the limit.

Provider references: [Blueprint specification](https://render.com/docs/blueprint-spec),
[compute plans](https://render.com/docs/compute-plans),
[free instance limits](https://render.com/docs/free).
