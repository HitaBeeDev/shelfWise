"use client";

import type { GiftClaim } from "@shelfwise/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { giftClaimKeys } from "@/lib/query-keys/account-keys";

import { snapshot } from "./snapshot";
import { subscribe } from "./subscribe";
import { useClaimGift } from "./use-claim-gift";
import { useReleaseClaim } from "./use-release-claim";

const NONE: Record<string, string> = {};

/**
 * Waits for the session: asking as a guest first would show a signed-in owner the marks for
 * a moment and spoil the surprise.
 */
export function useGiftClaims(shareToken: string) {
  const { user, status } = useUser();
  const key = giftClaimKeys.list(shareToken, user?.id ?? "guest");
  const queryClient = useQueryClient();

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

  const claim = useClaimGift(shareToken, key, refetch);
  const release = useReleaseClaim(shareToken, key, tokens, refetch);

  const claims = query.data?.claims ?? [];
  return {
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
