import { authResponseSchema } from "@shelfwise/shared";

import { apiFetch } from "@/lib/api/api-fetch";
import { API_BASE_URL } from "@/lib/env";

import { getAccessToken, getSession, setSession } from "../session-store";
import { broadcastSession } from "./broadcast-session";

export async function refreshOnce(tokenBefore: string | null): Promise<string | null> {
  // Another tab refreshed while this one waited for the lock and broadcast the result.
  const current = getAccessToken();
  if (current && current !== tokenBefore) return current;

  let res: Response;
  try {
    res = await apiFetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // Network failure (API asleep on Render, offline): the cookie may be perfectly good,
    // so this isn't a sign-out. Keep the session; the request that needed the token
    // fails, and the next one refreshes again. Other tabs aren't told anything. Only a
    // tab still loading (first open) has nothing to keep and shows signed out.
    if (getSession().status === "loading") setSession(null);
    return null;
  }

  if (!res.ok) {
    setSession(null);
    broadcastSession(null);
    return null;
  }

  const parsed = authResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    setSession(null);
    return null;
  }

  setSession(parsed.data);
  broadcastSession(parsed.data);
  return parsed.data.accessToken;
}
