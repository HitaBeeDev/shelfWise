"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { personalKeys } from "@/lib/query-keys/account-keys";
import { setRememberingViews } from "@/lib/recently-viewed/set-remembering-views";

import { useRecentlyViewed } from "./use-recently-viewed";
import { accountHistory } from "./view-history/account-history";
import { browserHistory } from "./view-history/browser-history";
import type { HistoryUpdate, ViewHistory } from "./view-history/view-history.types";

/**
 * Signed in, the account is the truth. Turning the account's switch on merges this
 * browser's list into it and deletes the browser copy, so there is only ever one list.
 */
export function useViewHistory(): ViewHistory | null {
  const { user, status } = useUser();
  const browser = useRecentlyViewed();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const account = useQuery({
    queryKey: personalKeys.recentlyViewed(userId ?? ""),
    queryFn: ({ signal }) => endpoint("account.recentlyViewed", { signal }),
    enabled: userId !== null,
  });
  const refresh = useCallback(
    () => void queryClient.invalidateQueries({ queryKey: personalKeys.all }),
    [queryClient],
  );
  const update = useMutation({
    mutationFn: (body: HistoryUpdate) => endpoint("account.updateRecentlyViewed", { body }),
    onSuccess: (data) => {
      queryClient.setQueryData(personalKeys.recentlyViewed(userId ?? ""), data);
      refresh();
    },
  });
  const clearAccount = useMutation({
    mutationFn: () => endpoint("account.clearRecentlyViewed"),
    onSuccess: refresh,
  });

  // Signed in to an account that remembers, with books left in this browser from before:
  // move them over once.
  const merged = useRef<string | null>(null);
  const accountOn = account.data?.remembering === true;
  useEffect(() => {
    const leftover = browser?.viewed ?? [];
    if (!userId || !accountOn || leftover.length === 0 || merged.current === userId) return;
    merged.current = userId;
    update.mutate({ add: leftover }, { onSuccess: () => setRememberingViews(false) });
  }, [userId, accountOn, browser, update]);

  return useMemo(() => {
    if (status === "loading" || !browser) return null;
    if (!userId) return browserHistory(browser, refresh);
    if (!account.data) return null;
    return accountHistory(account.data.remembering, {
      update: (body, onSuccess) => update.mutate(body, { onSuccess }),
      updateAsync: (body) => update.mutateAsync(body),
      clear: () => clearAccount.mutate(),
      pending: update.isPending || clearAccount.isPending,
    });
  }, [status, browser, userId, account.data, update, clearAccount, refresh]);
}
