/**
 * The whole API, served by the website's own deployment so both share one origin: a
 * first-party sign-in cookie and no CORS. The Nest app runs on a loopback port inside this
 * function (@shelfwise/api/serverless); requests are passed through as they are. After
 * each response the function stays up for the API's background work (inline jobs, the
 * demo payment webhooks, due sweeps).
 */
import path from "node:path";

import { after } from "next/server";

// The API is bundled into this route, so it can't find its model folder from its own file;
// the traced copy sits next to this app (next.config.ts outputFileTracingIncludes).
process.env.EMBEDDING_MODELS_DIR ??= path.join(process.cwd(), "../api/models");

/** Vercel Cron's daily call (vercel.json), for sweeps on a day nobody visits. */
const CRON_PATH = "/api/v1/cron/sweeps";

const load = () => import("@shelfwise/api/serverless");

async function forward(request: Request): Promise<Response> {
  const { embeddedApi, backgroundIdle } = await load();
  const api = await embeddedApi();
  after(async () => {
    await api.sweeps.run();
    await backgroundIdle();
  });
  const url = new URL(request.url);
  if (url.pathname === CRON_PATH) return cron(request, () => api.sweeps.run({ all: true }));
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(`${api.origin}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error Node's fetch needs this to stream a request body.
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
  });
  return new Response(response.body, { status: response.status, headers: response.headers });
}

/** Vercel sends `Authorization: Bearer $CRON_SECRET`; without the secret set, it's off. */
async function cron(request: Request, run: () => Promise<string[]>): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }
  return Response.json({ ran: await run() });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
export const OPTIONS = forward;
export const HEAD = forward;
