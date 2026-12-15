/**
 * The whole API, served by the website's own deployment so both share one origin: a
 * first-party sign-in cookie and no CORS. The Nest app runs on a loopback port inside this
 * function (@shelfwise/api/serverless); requests are passed through as they are.
 */
import path from "node:path";

// The API is bundled into this route, so it can't find its model folder from its own file;
// the traced copy sits next to this app (next.config.ts outputFileTracingIncludes).
process.env.EMBEDDING_MODELS_DIR ??= path.join(process.cwd(), "../api/models");

async function forward(request: Request): Promise<Response> {
  const { apiOrigin } = await import("@shelfwise/api/serverless");
  const url = new URL(request.url);
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-proto", url.protocol.replace(":", ""));
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const response = await fetch(`${await apiOrigin()}${url.pathname}${url.search}`, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error Node's fetch needs this to stream a request body.
    duplex: hasBody ? "half" : undefined,
    redirect: "manual",
  });
  return new Response(response.body, { status: response.status, headers: response.headers });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
export const OPTIONS = forward;
export const HEAD = forward;
