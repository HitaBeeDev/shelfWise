"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { endpoint } from "@/lib/api";
import { personalKeys } from "@/lib/query-keys";
import {
  clearRecentlyViewed,
  readRecentlyViewed,
  rememberViewed,
  setRememberingViews,
} from "@/lib/recently-viewed";

import { useRecentlyViewed } from "./use-recently-viewed";

export interface ViewHistory {
  /** "Remember books I look at" is on (the account's when signed in, else the browser's). */
  remembering: boolean;
  /** Ids to send as `?viewed=`: the browser's list for a guest, [] when signed in (the API reads the account's). */
  browserViewed: string[];
  setRemembering: (on: boolean) => void;
  /** The same, as a promise: rejects when the API refuses (for a switch that rolls back). */
  setRememberingAsync: (on: boolean) => Promise<unknown>;
  record: (productId: string) => void;
  clear: () => void;
  pending: boolean;
}

/**
 * ★ Recently viewed, per user or per browser (CHECKLIST 25.2): one interface for both.
 * Signed in, the account is the truth (it follows the reader across devices); a guest
 * keeps the list in this browser. Turning the account's switch on merges this browser's
 * list into it and deletes the browser copy, so there is one list. Null while the
 * session or the browser state is still unknown.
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
    mutationFn: (body: { remembering?: boolean; add?: string[] }) =>
      endpoint("account.updateRecentlyViewed", { body }),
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
    if (!userId) {
      return {
        remembering: browser.remembering,
        browserViewed: browser.viewed,
        setRemembering: (on: boolean) => {
          setRememberingViews(on);
          refresh();
        },
        setRememberingAsync: (on: boolean) => {
          setRememberingViews(on);
          refresh();
          return Promise.resolve();
        },
        record: (id: string) => {
          if (browser.remembering) rememberViewed(id);
        },
        clear: () => {
          clearRecentlyViewed();
          refresh();
        },
        pending: false,
      };
    }
    if (!account.data) return null;
    return {
      remembering: account.data.remembering,
      browserViewed: [],
      setRemembering: (on: boolean) =>
        update.mutate(
          on ? { remembering: true, add: readRecentlyViewed() } : { remembering: false },
          // The account holds the list now: no second copy in this browser.
          { onSuccess: () => setRememberingViews(false) },
        ),
      setRememberingAsync: (on: boolean) =>
        update
          .mutateAsync(
            on ? { remembering: true, add: readRecentlyViewed() } : { remembering: false },
          )
          .then(() => setRememberingViews(false)),
      record: (id: string) => {
        if (account.data.remembering) update.mutate({ add: [id] });
      },
      clear: () => clearAccount.mutate(),
      pending: update.isPending || clearAccount.isPending,
    };
  }, [status, browser, userId, account.data, update, clearAccount, refresh]);
}
