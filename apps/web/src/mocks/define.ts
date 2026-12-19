import {
  type ApiErrorBody,
  type AuthResponse,
  type AuthUser,
  type Contract,
  contract,
  COOKIES,
  DEMO_RESTRICTED,
  type EndpointDef,
  type EndpointName,
  type EndpointResponse,
  type Paginated,
  type ValidationErrorDetails,
} from "@shelfwise/shared";
import { z } from "zod";

import { db, DEMO_ACCOUNTS, type MockUser, nextId } from "./db";

// Errors

export class MockHttpError extends Error {
  constructor(
    readonly statusCode: number,
    readonly error: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new MockHttpError(404, "Not Found", `${what} not found`);
export const conflict = (message: string, details?: ValidationErrorDetails) =>
  new MockHttpError(409, "Conflict", message, details);
export const badRequest = (message: string, details?: ValidationErrorDetails) =>
  new MockHttpError(400, "Bad Request", message, details);

// Cookies

export const REFRESH_COOKIE = COOKIES.refresh;
export const CART_COOKIE = COOKIES.guestCart;

/**
 * Parsed from the request's Cookie header, never from MSW's shared cookie store: the mock
 * server serves many browsers, and one user's cookie must never reach another's request.
 */
export function readCookies(request: Request): Record<string, string> {
  const header = request.headers.get("cookie") ?? "";
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter((pair): pair is [string, string] => pair.length === 2 && pair[0] !== "")
      .map(([key, value]) => [key, decodeURIComponent(value)]),
  );
}

export function setCookie(headers: Headers, name: string, value: string, path: string) {
  headers.append(
    "Set-Cookie",
    `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=604800`,
  );
}

export function clearCookie(headers: Headers, name: string, path: string) {
  headers.append("Set-Cookie", `${name}=; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=0`);
}

// Sessions

const ACCESS_TOKEN_TTL_MS = 15 * 60_000;

export function toAuthUser(user: MockUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.emailVerified,
    demo: user.email === DEMO_ACCOUNTS.guest.email,
  };
}

/** New refresh session + access token, like a real login. Sets the refresh cookie. */
export function issueSession(user: MockUser, headers: Headers): AuthResponse {
  const sessionId = nextId("ses");
  db.sessions.set(sessionId, user.id);
  setCookie(headers, REFRESH_COOKIE, sessionId, "/api/v1/auth");
  return { accessToken: issueAccessToken(user.id), user: toAuthUser(user) };
}

export function issueAccessToken(userId: string): string {
  const token = `mock_at_${nextId("tok")}`;
  db.accessTokens.set(token, { userId, expiresAt: Date.now() + ACCESS_TOKEN_TTL_MS });
  return token;
}

/** undefined = no Authorization header; null = a header with a bad or expired token. */
function userFromBearer(request: Request): MockUser | null | undefined {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return undefined;
  const entry = db.accessTokens.get(header.slice("Bearer ".length));
  if (!entry || entry.expiresAt < Date.now()) return null;
  return db.users.find((u) => u.id === entry.userId) ?? null;
}

// Lists

/** Slices a list into the contract's pagination shape; honours the "empty" toggle. */
export function paginate<T>(items: T[], page: number, limit: number): Paginated<T> {
  const all = db.settings.empty ? [] : items;
  return {
    items: all.slice((page - 1) * limit, page * limit),
    pageInfo: {
      page,
      limit,
      totalItems: all.length,
      totalPages: Math.ceil(all.length / limit),
    },
  };
}

// The handler factory

type Parsed<N extends EndpointName, K extends "query" | "body"> = Contract[N] extends {
  [P in K]: z.ZodType;
}
  ? z.output<Contract[N][K]>
  : undefined;

export interface MockContext<N extends EndpointName> {
  request: Request;
  params: Record<string, string>;
  query: Parsed<N, "query">;
  body: Parsed<N, "body">;
  /** The signed-in user (null when signed out). Guaranteed for `user`/`admin` endpoints. */
  user: MockUser | null;
  cookies: Record<string, string>;
  /** Headers added to the response (Set-Cookie). */
  headers: Headers;
}

type Resolver<N extends EndpointName> = (
  ctx: MockContext<N>,
) => EndpointResponse<N> | Response | Promise<EndpointResponse<N> | Response>;

/** Endpoints that keep working while "fail all" is on, so you stay signed in. */
const NEVER_FAIL = new Set<EndpointName>(["auth.refresh", "health.live", "health.ready"]);

function errorResponse(err: MockHttpError, requestId: string, headers = new Headers()): Response {
  headers.set("x-request-id", requestId);
  const body: ApiErrorBody = {
    statusCode: err.statusCode,
    error: err.error,
    message: err.message,
    ...(err.details === undefined ? {} : { details: err.details }),
    requestId,
  };
  return Response.json(body, { status: err.statusCode, headers });
}

function parseOrThrow<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  // Full dot paths ("shippingAddress.postalCode"), the shape the web forms map onto fields.
  const fieldErrors: Record<string, string[]> = {};
  const formErrors: string[] = [];
  for (const issue of result.error.issues) {
    const path = issue.path.map(String).join(".");
    if (path) (fieldErrors[path] ??= []).push(issue.message);
    else formErrors.push(issue.message);
  }
  throw badRequest("Validation failed", { fieldErrors, formErrors });
}

/** `headers` again, because a browser's `Response` hides Set-Cookie. */
export interface MockAnswer {
  response: Response;
  headers: Headers;
}

export interface MockHandler {
  method: EndpointDef["method"];
  path: string;
  run: (
    request: Request,
    params: Record<string, string>,
    cookies: Record<string, string>,
  ) => Promise<MockAnswer>;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One handler per contract endpoint, run by MSW in tests (node.ts) and directly by the
 * hosted demo (answer.ts). Does what the real API's framework does:
 * auth by `def.auth`, query/body validation with the shared schemas (400 in the agreed
 * shape), the contract's response schema checked on the way out, errors as `ApiError`.
 */
export function handle<N extends EndpointName>(name: N, resolver: Resolver<N>): MockHandler {
  const def: EndpointDef = contract[name];

  const respond = async (
    request: Request,
    params: Record<string, string>,
    cookies: Record<string, string>,
    headers: Headers,
  ): Promise<Response> => {
    const requestId = nextId("req");
    headers.set("x-request-id", requestId);
    try {
      if (db.settings.latencyMs > 0) await pause(db.settings.latencyMs);
      if (db.settings.failAll && !NEVER_FAIL.has(name)) {
        throw new MockHttpError(500, "Internal Server Error", "Forced failure (mock toolbar)");
      }

      const bearer = def.auth === "public" ? undefined : userFromBearer(request);
      if (bearer === null) throw new MockHttpError(401, "Unauthorized", "Access token expired");
      const user = bearer ?? null;
      if ((def.auth === "user" || def.auth === "admin") && !user) {
        throw new MockHttpError(401, "Unauthorized", "Sign in to continue");
      }
      if (def.auth === "admin" && user?.role !== "ADMIN") {
        throw new MockHttpError(403, "Forbidden", "Admins only");
      }
      if (def.demo === "blocked" && user && toAuthUser(user).demo) {
        throw new MockHttpError(403, "Forbidden", DEMO_RESTRICTED);
      }

      const url = new URL(request.url);
      const query = def.query
        ? parseOrThrow(def.query, Object.fromEntries(url.searchParams))
        : undefined;
      const rawBody: unknown = def.body ? await request.json().catch(() => undefined) : undefined;
      const body = def.body ? parseOrThrow(def.body, rawBody) : undefined;

      const result = await resolver({
        request,
        params,
        query: query as Parsed<N, "query">,
        body: body as Parsed<N, "body">,
        user,
        cookies,
        headers,
      });

      if (result instanceof Response) return result;
      if (def.response === null || def.response === "redirect") {
        return new Response(null, { status: 204, headers });
      }
      if (def.response === "pdf") {
        // Resolvers of PDF routes return a Response; anything else is a mock bug.
        throw new MockHttpError(500, "MockContractViolation", `${name} must return a PDF`);
      }

      const checked = def.response.safeParse(result);
      if (!checked.success) {
        console.error(`[mock] ${name} response violates the contract`, checked.error.issues);
        throw new MockHttpError(
          500,
          "MockContractViolation",
          `Mock response for ${name} doesn't match the contract`,
          checked.error.issues,
        );
      }
      return Response.json(result, { status: def.status ?? 200, headers });
    } catch (err) {
      if (err instanceof MockHttpError) return errorResponse(err, requestId, headers);
      console.error(`[mock] ${name} crashed`, err);
      return errorResponse(
        new MockHttpError(500, "Internal Server Error", "Mock handler crashed"),
        requestId,
        headers,
      );
    }
  };

  return {
    method: def.method,
    path: def.path,
    run: async (request, params, cookies) => {
      const headers = new Headers();
      return { response: await respond(request, params, cookies, headers), headers };
    },
  };
}
