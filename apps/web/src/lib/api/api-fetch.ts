import { STANDALONE } from "@/lib/env";

/** `fetch` for the browser's API calls. In the hosted demo they never leave the browser. */
export async function apiFetch(url: string, init: RequestInit): Promise<Response> {
  if (!STANDALONE) return fetch(url, init);
  const { browserFetch } = await import("@/mocks/browser");
  return browserFetch(url, init);
}
