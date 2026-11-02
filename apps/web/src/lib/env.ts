/** Origin of the Shelfwise API (or the mock API). Inlined at build time, so it is safe in the browser. */
export const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(
  /\/$/,
  "",
);

/** Every API route lives under the global prefix `/api/v1` (Phase 9). */
export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

/** `NEXT_PUBLIC_API_MOCKING=enabled`: talking to the mock API (`pnpm dev:mock`). */
export const API_MOCKING = process.env.NEXT_PUBLIC_API_MOCKING === "enabled";

/** Public origin of the web app: canonical URLs, Open Graph, JSON-LD. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
