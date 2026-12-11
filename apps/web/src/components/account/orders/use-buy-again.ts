"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys/account-keys";

import { buyAgainSummary } from "./data/buy-again-summary";

export function useBuyAgain(orderNumber: string) {
  const t = useT();
  const localize = useLocalizeMessage();
  const toast = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => endpoint("orders.buyAgain", { params: { number: orderNumber } }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      toast({
        title: t(result.added.length > 0 ? "orderActions.added" : "orderActions.nothingAdded"),
        description: buyAgainSummary(result, localize),
      });
    },
    onError: (error) =>
      toast({
        title: t("orderActions.addFailed"),
        description: error instanceof ApiError ? localize(error.message) : undefined,
        variant: "error",
      }),
  });
}
