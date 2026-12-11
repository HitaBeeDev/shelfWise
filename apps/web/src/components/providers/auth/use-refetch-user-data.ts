"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import type { Session } from "@/lib/auth/session-store";
import { authKeys, cartKeys, orderKeys } from "@/lib/query-keys/account-keys";
import { adminKeys } from "@/lib/query-keys/admin-keys";

/**
 * When the signed-in user changes (sign-in, sign-out, another tab), data that belongs to
 * a user must be fetched again: the cart (merged on sign-in), orders, admin views.
 */
export function useRefetchUserData(session: Session) {
  const queryClient = useQueryClient();
  const userId = session.status === "loading" ? undefined : (session.user?.id ?? null);
  const previousUserId = useRef(userId);
  useEffect(() => {
    if (userId === undefined || previousUserId.current === userId) return;
    previousUserId.current = userId;
    for (const queryKey of [cartKeys.all, orderKeys.all, adminKeys.all, authKeys.me]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [userId, queryClient]);
}
