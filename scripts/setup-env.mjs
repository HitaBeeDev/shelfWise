// First-run helper for `pnpm dev`: creates the local env files from their committed
// examples when they don't exist yet. Never overwrites a value you already have.
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const API_ENV = "apps/api/.env";
const WEB_ENV = "apps/web/.env.local";

const files = [
  ["apps/api/.env.example", API_ENV],
  ["apps/web/.env.example", WEB_ENV],
];

for (const [example, target] of files) {
  if (existsSync(target)) continue;
  copyFileSync(example, target);
  console.log(`Created ${target} from ${example}. Edit it if your setup differs.`);
}

/*
 * REVALIDATE_SECRET: the API calls the website's /api/revalidate with it after an admin
 * edit, so cached pages (a book's price, stock) refresh. Both apps need the same value;
 * without it an edited book page stayed stale for days locally. Filled in only where
 * it's missing: one shared random value, or the one app's value copied to the other.
 */
const KEY = "REVALIDATE_SECRET";
const line = new RegExp(`^${KEY}=(.*)$`, "m");
const commented = new RegExp(`^#\\s*${KEY}=.*$`, "m");

const valueIn = (file) => line.exec(readFileSync(file, "utf8"))?.[1]?.trim() || null;

function write(file, value) {
  const text = readFileSync(file, "utf8");
  const entry = `${KEY}=${value}`;
  const next = line.test(text)
    ? text.replace(line, entry)
    : commented.test(text)
      ? text.replace(commented, entry)
      : `${text.replace(/\n?$/, "\n")}${entry}\n`;
  writeFileSync(file, next);
}

const api = valueIn(API_ENV);
const web = valueIn(WEB_ENV);
if (api && web && api !== web) {
  console.warn(
    `${KEY} differs between ${API_ENV} and ${WEB_ENV}: admin edits won't refresh cached pages until they match.`,
  );
} else if (!api || !web) {
  const secret = api ?? web ?? randomBytes(48).toString("base64url");
  if (!api) write(API_ENV, secret);
  if (!web) write(WEB_ENV, secret);
  console.log(
    `Set ${KEY} in ${[!api && API_ENV, !web && WEB_ENV].filter(Boolean).join(" and ")} (admin edits refresh cached pages).`,
  );
}
