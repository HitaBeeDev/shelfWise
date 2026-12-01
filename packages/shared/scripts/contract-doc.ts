/**
 * Writes docs/API_CONTRACT.md from `contract` (src/contract.ts), so the doc can't drift
 * from the code. Reads the built package: run `pnpm build` first (the script does).
 *
 * Usage: pnpm --filter @shelfwise/shared contract:doc     (write)
 *        pnpm --filter @shelfwise/shared test             (--check: fail if it differs)
 *
 * Everything in the doc comes from here, prose included: a hand edit to the .md is
 * undone by the next run, and \`test\` fails until it is moved into this file.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import * as prettier from "prettier";

import * as shared from "../dist/index.js";

type Def = {
  method: string;
  path: string;
  auth: string;
  summary: string;
  query?: unknown;
  body?: unknown;
  response: unknown;
  status?: number;
};

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../../docs/API_CONTRACT.md");

/** schema object → its export name, e.g. bookDetailSchema → BookDetail. */
const names = new Map<unknown, string>();
for (const [exportName, value] of Object.entries(shared)) {
  if (exportName.endsWith("Schema") && value && typeof value === "object" && !names.has(value)) {
    const base = exportName.slice(0, -"Schema".length);
    names.set(value, base.charAt(0).toUpperCase() + base.slice(1));
  }
}

function schemaName(schema: unknown): string {
  if (schema === undefined) return "–";
  if (schema === null) return "204 No Content";
  if (schema === "redirect") return "302 redirect";
  if (schema === "pdf") return "PDF (`application/pdf`)";
  const name = names.get(schema);
  if (!name) throw new Error("Every contract schema must be a named export ending in Schema");
  return `\`${name}\``;
}

const AUTH_LABEL: Record<string, string> = {
  public: "public",
  optional: "guest or user",
  user: "user",
  admin: "**admin**",
  "refresh-cookie": "refresh cookie",
  "stripe-signature": "Stripe signature",
};

const SECTION_TITLES: Record<string, string> = {
  books: "Catalog",
  authors: "Catalog",
  genres: "Catalog",
  search: "★ Smart search",
  auth: "Auth",
  account: "Account",
  cart: "Cart",
  checkout: "Checkout, orders & payments",
  orders: "Checkout, orders & payments",
  payments: "Checkout, orders & payments",
  admin: "Admin (role ADMIN)",
  health: "Health",
};

const routes = new Set<string>();
for (const [name, def] of Object.entries(shared.contract as Record<string, Def>)) {
  const route = `${def.method} ${def.path}`;
  if (routes.has(route)) throw new Error(`Duplicate route ${route} (${name})`);
  routes.add(route);
}

const sections = new Map<string, string[]>();
for (const [name, def] of Object.entries(shared.contract as Record<string, Def>)) {
  const section = SECTION_TITLES[name.split(".")[0] ?? ""] ?? "Other";
  const rows = sections.get(section) ?? [];
  const response =
    def.status === 201 ? `${schemaName(def.response)} (201)` : schemaName(def.response);
  rows.push(
    `| \`${def.method}\` | \`${def.path}\` | ${AUTH_LABEL[def.auth] ?? def.auth} | ${
      def.query ? schemaName(def.query) : def.body ? schemaName(def.body) : "–"
    } | ${response} | ${def.summary} |`,
  );
  sections.set(section, rows);
}

const total = Object.keys(shared.contract).length;
/** Every cache tag, from \`cacheTags\` itself: "books", "book:{slug}", "work:{id}"… */
const tags = Object.entries(shared.cacheTags as Record<string, string | ((p: string) => string)>)
  .map(
    ([key, tag]) =>
      `\`${typeof tag === "string" ? tag : tag(key === "work" ? "{id}" : "{slug}")}\``,
  )
  .join(", ");
const events = Object.entries(shared.adminSocketEvents as Record<string, unknown>)
  .map(([event, schema]) => `| \`${event}\` | ${schemaName(schema)} |`)
  .join("\n");

const doc = `# Shelfwise — API contract

> **Generated** from \`packages/shared/src/contract.ts\` by \`pnpm --filter @shelfwise/shared contract:doc\`. Don't edit by hand: change the contract, then regenerate.

${total} endpoints. The NestJS API implements exactly this list, and the MSW handlers in the website's tests mock exactly this list. Schema names refer to the Zod schemas in \`packages/shared\` (\`BookDetail\` = \`bookDetailSchema\`).

## Conventions

- **Base URL:** \`/api/v1\` on the API origin. All bodies are JSON.
- **Auth:** access token in \`Authorization: Bearer …\` (15 min, kept in memory). The refresh token is an httpOnly cookie, sent only to \`/auth/refresh\` and \`/auth/logout\`. Guest carts use a signed guest cookie.
- **Money:** integer **cents**, EUR, **gross** (7% VAT included). The client never sends a price; the server always recomputes totals.
- **Pagination:** query \`page\` (from 1) and \`limit\` (default ${shared.DEFAULT_PAGE_SIZE}, max ${shared.MAX_PAGE_SIZE}); response \`{ items, pageInfo: { page, limit, totalItems, totalPages } }\`.
- **Query strings:** booleans are \`true\` / \`false\`; prices in cents; years as numbers; search \`ignore\` is comma-separated.
- **Timestamps:** ISO 8601 with offset. Dates (\`from\`, \`to\`, revenue series) are \`YYYY-MM-DD\` in Europe/Berlin.
- **Errors:** every non-2xx response is \`ApiError\`:

  \`\`\`json
  { "statusCode": 400, "error": "Bad Request", "message": "Validation failed", "details": { "fieldErrors": { "email": ["Enter an email address like name@example.com."] } }, "requestId": "req_7f3a9c" }
  \`\`\`

  Validation errors (400) put \`ValidationErrorDetails\` in \`details\`: keys are dot paths into the body (\`shippingAddress.postalCode\`), which the web app maps onto form fields. \`requestId\` matches the \`x-request-id\` header and the server logs.
- **Status codes:** 401 = missing/expired access token (client refreshes once, then retries) · 403 = wrong role · 404 = not found **or not yours** (other users' orders) · 409 = conflict (email taken, stock gone) · 429 = rate limited.

## Endpoints

Request column: the query schema for \`GET\`, the body schema otherwise.

${[...sections]
  .map(
    ([title, rows]) =>
      `### ${title}\n\n| Method | Path | Auth | Request | Response | What it does |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}`,
  )
  .join("\n\n")}

## Realtime: Socket.IO namespace \`/admin\`

Admins only: the access token is checked on every (re)connect (\`auth\` is a function returning a fresh token). Events are emitted after the database commit.

Served by the API (\`AdminGateway\`, \`apps/api/src/modules/events\`) on its own HTTP server, default path \`/socket.io\`, websocket transport, CORS = \`WEB_ORIGIN\`. Server → client only. Handshake: \`auth.token\` must be a valid access token (JWT, HS256, ${shared.ACCESS_TOKEN_TTL_MINUTES} min) whose user is an ADMIN in the database at that moment; otherwise \`connect_error\` with the message \`Admins only\`. The server disconnects the socket when its token expires (reason \`io server disconnect\`), and the client reconnects with a fresh token.

| Event | Payload |
| --- | --- |
${events}

When each is sent (always after the commit):

- \`order.created\`: checkout, once the order's payment has started (an order whose payment couldn't start is deleted and never announced).
- \`order.status_changed\`: every status change, whoever made it (Stripe webhooks, the expiry sweep, admin actions). \`transitionOrder()\` records it on the transaction and \`OrderTransactions.run()\` sends it after the commit; a rollback sends nothing.
- \`order.paid\`: the capture webhook, in addition to its \`order.status_changed\` (AUTHORIZED → PAID).
- \`stock.low\`: once per threshold crossing, after the alert's claim commits.

Delivery: the API's Socket.IO Redis adapter shares every broadcast between API instances, and the worker (expiry sweep, low-stock checks), which has no socket server, publishes with \`@socket.io/redis-emitter\`; the adapter delivers to the admins on every instance. Channels are prefixed with \`SOCKET_IO_REDIS_KEY\`. With Redis down, each API instance still delivers its own events to its own admins; the worker's are lost (logged).

Payloads are the \`packages/shared\` schemas (\`adminSocketEvents\`), checked three times: the API parses every payload before sending and sends the parsed copy (fields outside the schema, such as a customer's email, are stripped); the e2e suite fails any test in which real code publishes a payload that doesn't match (\`apps/api/test/setup/admin-event-contract.ts\`); the web client parses again and drops anything malformed.

## Web app routes the API calls

| Method | Path (web origin) | Auth | What it does |
| --- | --- | --- | --- |
| \`POST\` | \`${shared.REVALIDATE_PATH}\` | shared secret header | Admin writes revalidate ISR cache tags: ${tags} |
`;

// Formatted here, so \`--check\` compares exactly what would be written.
const formatted = await prettier.format(doc, {
  ...(await prettier.resolveConfig(OUT)),
  filepath: OUT,
});

if (process.argv.includes("--check")) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== formatted) {
    console.error(
      "✘ docs/API_CONTRACT.md is out of date (or was edited by hand). Change the contract or this generator, then run pnpm --filter @shelfwise/shared contract:doc.",
    );
    process.exit(1);
  }
  console.log(`✔ docs/API_CONTRACT.md matches the contract: ${total} endpoints`);
} else {
  writeFileSync(OUT, formatted);
  console.log(`✔ docs/API_CONTRACT.md: ${total} endpoints`);
}
