"use client";

import type { Cart } from "@shelfwise/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { ApiError } from "@/lib/api-error";
import { cartKeys } from "@/lib/query-keys/account-keys";

import { CART_MUTATION_KEY, CART_SCOPE } from "./cart-mutation.constants";

export function useCartMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<Cart>,
  failureTitle: MessageKey,
  afterSuccess?: () => void,
) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  return useMutation({
    mutationKey: CART_MUTATION_KEY,
    scope: CART_SCOPE,
    mutationFn,
    onSuccess: (cart: Cart) => {
      queryClient.setQueryData(cartKeys.all, cart);
      afterSuccess?.();
    },
    onError: (error) => {
      toast({
        title: t(failureTitle),
        description: error instanceof ApiError ? localize(error.message) : t("cartToast.undone"),
        variant: "error",
      });
      // Refetch the truth; useCartSync writes it into the store once the queue is empty.
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}
