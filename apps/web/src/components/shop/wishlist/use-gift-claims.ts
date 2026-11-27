"use client";

import type { GiftClaim, GiftClaims } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { forgetClaimToken, readClaimTokens, saveClaimToken } from "@/lib/gift-claims";
import { giftClaimKeys } from "@/lib/query-keys";

const NONE: Record<string, string> = {};
/**
 * This browser's undo tokens as an external store: every card on the page reads the same
 * snapshot (stable until a mark is made or undone here), and changes notify them all.
 */
const listeners = new Set<() => void>();
const snapshots = new Map<string, Record<string, string>>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const snapshot = (shareToken: string) => {
  if (!snapshots.has(shareToken)) snapshots.set(shareToken, readClaimTokens(shareToken));
  return snapshots.get(shareToken)!;
};
const changed = (shareToken: string) => {
  snapshots.delete(shareToken);
  for (const listener of listeners) listener();
};

/**
 * ★ "Already bought" on a shared wishlist (CHECKLIST 25.6). One query per list and
 * viewer, shared by the header and every card. It waits for the session: asking as a
 * guest first would show a signed-in owner the marks for a moment and spoil the surprise.
 *
 * `hidden`: the owner is looking, so nothing is shown and nothing can be marked. A mark
 * made here keeps its undo token in this browser; only that token takes it back.
 */
export function useGiftClaims(shareToken: string) {
  const { user, status } = useUser();
  const key = giftClaimKeys.list(shareToken, user?.id ?? "guest");
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const errorText = (error: unknown) =>
    error instanceof ApiError ? localize(error.message) : undefined;

  // Server render: none (no storage); the client reads them once hydrated.
  const tokens = useSyncExternalStore(
    subscribe,
    () => snapshot(shareToken),
    () => NONE,
  );

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) =>
      endpoint("wishlists.claims", { params: { token: shareToken }, signal }),
    enabled: status !== "loading",
    staleTime: 30_000,
  });
  const refetch = () => void queryClient.invalidateQueries({ queryKey: key });

  const claim = useMutation({
    mutationFn: ({ productId, buyerName }: { productId: string; buyerName?: string }) =>
      endpoint("wishlists.claim", {
        params: { token: shareToken },
        body: { productId, ...(buyerName ? { buyerName } : {}) },
      }),
    onSuccess: ({ claimToken }, { productId, buyerName }) => {
      saveClaimToken(shareToken, productId, claimToken);
      changed(shareToken);
      // Show it at once; the refetch brings the server's time.
      queryClient.setQueryData<GiftClaims>(key, (current) => ({
        hidden: false,
        claims: [
          ...(current?.claims ?? []),
          { productId, claimedAt: new Date().toISOString(), buyerName: buyerName?.trim() || null },
        ],
      }));
      toast({ title: t("claimToast.marked"), description: t("claimToast.markedHint") });
    },
    onError: (error) =>
      toast({ title: t("claimToast.markFailed"), description: errorText(error), variant: "error" }),
    onSettled: refetch,
  });

  const release = useMutation({
    mutationFn: (productId: string) =>
      endpoint("wishlists.releaseClaim", {
        params: { token: shareToken, productId },
        body: { claimToken: tokens[productId] ?? "" },
      }),
    onSuccess: (_data, productId) => {
      forgetClaimToken(shareToken, productId);
      changed(shareToken);
      queryClient.setQueryData<GiftClaims>(
        key,
        (current) =>
          current && {
            ...current,
            claims: current.claims.filter((c) => c.productId !== productId),
          },
      );
    },
    onError: (error, productId) => {
      // 404: the mark is gone (the owner removed the book) or isn't ours any more.
      if (error instanceof ApiError && error.statusCode === 404) {
        forgetClaimToken(shareToken, productId);
        changed(shareToken);
      }
      toast({ title: t("claimToast.undoFailed"), description: errorText(error), variant: "error" });
    },
    onSettled: refetch,
  });

  const claims = query.data?.claims ?? [];
  return {
    /** False until the session and the marks are known: show nothing until then. */
    ready: query.isSuccess,
    hidden: query.data?.hidden ?? false,
    claims,
    claimOf: (productId: string): GiftClaim | undefined =>
      claims.find((c) => c.productId === productId),
    /** This browser made the mark, so it can undo it. */
    isMine: (productId: string) => productId in tokens,
    claim: claim.mutate,
    release: release.mutate,
    pending: claim.isPending || release.isPending,
  };
}
