"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { paymentKeys } from "@/lib/query-keys/account-keys";

/** Removing a card from the account keeps its balance. */
export function useWalletCards() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const key = paymentKeys.wallet(user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
  const add = useMutation({
    mutationFn: (code: string) => endpoint("giftCards.addToWallet", { body: { code } }),
    onSuccess: (wallet) => queryClient.setQueryData(key, wallet),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("giftCards.removeFromWallet", { params: { id } }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  });
  return { query, add, remove };
}
