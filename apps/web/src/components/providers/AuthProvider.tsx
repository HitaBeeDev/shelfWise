"use client";

import type { AuthResponse, AuthUser, Role } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import { api } from "@/lib/api";
import { broadcastSession, refreshAccessToken } from "@/lib/auth/refresh";
import {
  getServerSession,
  getSession,
  type Session,
  setSession,
  subscribe,
} from "@/lib/auth/session-store";

interface AuthContextValue {
  session: Session;
  /** Store the result of a login, register or OAuth callback. */
  signIn: (result: AuthResponse) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribe, getSession, getServerSession);
  const queryClient = useQueryClient();

  // Silent refresh on load: the httpOnly refresh cookie turns into an in-memory
  // access token. Single-flight, so StrictMode's double effect makes one request.
  useEffect(() => {
    if (getSession().status === "loading") void refreshAccessToken();
  }, []);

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
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

const noopSubscribe = () => () => undefined;

/**
 * The signed-in user, or null while loading / signed out. Check `status` to tell them apart.
 *
 * Hydration-safe: the server always renders "loading". A component that hydrates late
 * (inside a streamed Suspense boundary) would otherwise read the already-known session
 * from context and render something different from the server HTML. Reporting "loading"
 * until this component itself has hydrated keeps the first client render identical.
 */
export function useUser(): {
  user: AuthUser | null;
  status: Session["status"];
  hasRole: (role: Role) => boolean;
} {
  const { session } = useAuth();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const current = hydrated ? session : getServerSession();
  const hasRole = useCallback((role: Role) => current.user?.role === role, [current.user]);
  return { user: current.user, status: current.status, hasRole };
}
