"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { paymentKeys } from "@/lib/query-keys/account-keys";

export function useSavedPaymentMethods() {
  const { user } = useUser();
  const saved = useQuery({
    queryKey: paymentKeys.methods(user?.id ?? ""),
    queryFn: ({ signal }) => endpoint("payments.methods", { signal }),
    enabled: Boolean(user),
  });
  return saved.data?.methods ?? [];
}
