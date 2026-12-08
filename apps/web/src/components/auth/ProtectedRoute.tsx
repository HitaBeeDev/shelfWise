"use client";

import type { Role } from "@shelfwise/shared";
import { type ReactNode, useEffect } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { useLocalizedRouter, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";

interface ProtectedRouteProps {
  children: ReactNode;
  role?: Role;
  /** Shown while the silent refresh is running. */
  fallback?: ReactNode;
}

/**
 * UX only: it keeps signed-out users from seeing an empty page. The API enforces auth and
 * roles on every request, so hiding a page here never protects any data.
 */
export function ProtectedRoute({ children, role, fallback = null }: ProtectedRouteProps) {
  const { status, hasRole } = useUser();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  const t = useT();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(routes.signIn(pathname));
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") return fallback;

  if (role && !hasRole(role)) {
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">{t("protected.noAccess")}</h1>
        <p className="mt-2 text-sm opacity-70">{t("protected.noPermission")}</p>
      </div>
    );
  }

  return children;
}
