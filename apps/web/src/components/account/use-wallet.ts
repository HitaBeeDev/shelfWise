"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { endpoint } from "@/lib/api";
import { paymentKeys } from "@/lib/query-keys";

export function useWallet() {
  const { user } = useUser();
  return useQuery({
    queryKey: paymentKeys.wallet(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: Boolean(user),
  });
}
