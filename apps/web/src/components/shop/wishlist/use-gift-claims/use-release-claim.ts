"use client";

import type { GiftClaims } from "@shelfwise/shared";
import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { forgetClaimToken } from "@/lib/gift-claims/forget-claim-token";

import { changed } from "./changed";

export function useReleaseClaim(
  shareToken: string,
  key: QueryKey,
  tokens: Record<string, string>,
  refetch: () => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const forget = (productId: string) => {
    forgetClaimToken(shareToken, productId);
    changed(shareToken);
  };
  return useMutation({
    mutationFn: (productId: string) =>
      endpoint("wishlists.releaseClaim", {
        params: { token: shareToken, productId },
        body: { claimToken: tokens[productId] ?? "" },
      }),
    onSuccess: (_data, productId) => {
      forget(productId);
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
      if (error instanceof ApiError && error.statusCode === 404) forget(productId);
      toast({
        title: t("claimToast.undoFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      });
    },
    onSettled: refetch,
  });
}
