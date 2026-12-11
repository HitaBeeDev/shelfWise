"use client";

import type { GiftClaims } from "@shelfwise/shared";
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { saveClaimToken } from "@/lib/gift-claims/save-claim-token";

import { changed } from "./changed";

/** Marks a book as bought; this browser keeps the token that can undo it. */
export function useClaimGift(shareToken: string, key: QueryKey, refetch: () => void) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  return useMutation({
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
      toast({
        title: t("claimToast.markFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
    onSettled: refetch,
  });
}
