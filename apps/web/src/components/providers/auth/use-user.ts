"use client";

import type { AuthUser, Role } from "@shelfwise/shared";
import { useCallback } from "react";

import { getServerSession, type Session } from "@/lib/auth/session-store";
import { useHydrated } from "@/lib/use-hydrated";

import { useAuth } from "./use-auth";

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
  const hydrated = useHydrated();
  const current = hydrated ? session : getServerSession();
  const hasRole = useCallback((role: Role) => current.user?.role === role, [current.user]);
  return { user: current.user, status: current.status, hasRole };
}
