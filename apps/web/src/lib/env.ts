/** Origin of the Shelfwise API. Inlined at build time, so it is safe in the browser. */
const API_ORIGIN = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/** Every API route lives under the global prefix `/api/v1` (Phase 9). */
export const API_BASE_URL = `${API_ORIGIN.replace(/\/$/, "")}/api/v1`;
