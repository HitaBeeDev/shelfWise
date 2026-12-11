"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys";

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
        description: [
          result.added.map((a) => `${a.quantity} × ${a.title}`).join(", "),
          result.skipped.map((s) => `${s.title}: ${localize(s.reason)}`).join(" "),
        ]
          .filter(Boolean)
          .join(" · "),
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
