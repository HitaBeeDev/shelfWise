/**
 * Writes docs/API_CONTRACT.md from `contract` (src/contract.ts), so the doc can't drift
 * from the code. Reads the built package: run `pnpm build` first (the script does).
 *
 * Usage: pnpm --filter @shelfwise/shared contract:doc
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
const events = Object.entries(shared.adminSocketEvents as Record<string, unknown>)
  .map(([event, schema]) => `| \`${event}\` | ${schemaName(schema)} |`)
  .join("\n");

const doc = `# Shelfwise — API contract

> **Generated** from \`packages/shared/src/contract.ts\` by \`pnpm --filter @shelfwise/shared contract:doc\`. Don't edit by hand: change the contract, then regenerate.

${total} endpoints. MSW mocks exactly this list (Phase 3.2) and the NestJS API implements exactly this list (Phases 9–17). Schema names refer to the Zod schemas in \`packages/shared\` (\`BookDetail\` = \`bookDetailSchema\`).

## Conventions

- **Base URL:** \`/api/v1\` on the API origin. All bodies are JSON.
- **Auth:** access token in \`Authorization: Bearer …\` (15 min, kept in memory). The refresh token is an httpOnly cookie, sent only to \`/auth/refresh\` and \`/auth/logout\`. Guest carts use a signed guest cookie.
- **Money:** integer **cents**, EUR, **gross** (7% VAT included). The client never sends a price; the server always recomputes totals.
- **Pagination:** query \`page\` (from 1) and \`limit\` (default ${shared.DEFAULT_PAGE_SIZE}, max ${shared.MAX_PAGE_SIZE}); response \`{ items, pageInfo: { page, limit, totalItems, totalPages } }\`.
- **Query strings:** booleans are \`true\` / \`false\`; prices in cents; years as numbers; search \`ignore\` is comma-separated.
- **Timestamps:** ISO 8601 with offset. Dates (\`from\`, \`to\`, revenue series) are \`YYYY-MM-DD\` in Europe/Berlin.
- **Errors:** every non-2xx response is \`ApiError\`:

  \`\`\`json
  { "statusCode": 400, "error": "Bad Request", "message": "Validation failed", "details": { "fieldErrors": { "email": ["Enter a valid email address."] } }, "requestId": "req_7f3a9c" }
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

| Event | Payload |
| --- | --- |
${events}

## Web app routes the API calls

| Method | Path (web origin) | Auth | What it does |
| --- | --- | --- | --- |
| \`POST\` | \`/api/revalidate\` | shared secret header | Admin writes revalidate ISR cache tags: \`books\`, \`book:{slug}\`, \`work:{id}\`, \`author:{slug}\`, \`genre:{slug}\` |
`;

writeFileSync(OUT, doc);
console.log(`✔ docs/API_CONTRACT.md: ${total} endpoints`);
