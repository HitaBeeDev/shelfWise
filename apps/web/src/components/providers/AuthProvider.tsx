"use client";

import type { AuthResponse } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { api } from "@/lib/api/api";
import { broadcastSession } from "@/lib/auth/refresh/broadcast-session";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { getServerSession, getSession, setSession, subscribe } from "@/lib/auth/session-store";

import { AuthContext } from "./auth/auth-context";
import { useRefetchUserData } from "./auth/use-refetch-user-data";

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSession, getServerSession);
  const queryClient = useQueryClient();

  // Silent refresh on load: the httpOnly refresh cookie turns into an in-memory
  // access token. Single-flight, so StrictMode's double effect makes one request.
  useEffect(() => {
    if (getSession().status === "loading") void refreshAccessToken();
  }, []);

  useRefetchUserData(session);

  const signIn = useCallback((result: AuthResponse) => {
    setSession(result);
    broadcastSession(result);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Sign out locally even if the API is unreachable.
    }
    setSession(null);
    broadcastSession(null);
    // resetQueries, not clear(): clear() detaches queries still on screen, so they never refetch.
    void queryClient.resetQueries();
  }, [queryClient]);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
