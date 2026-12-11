"use client";

import type { SavedPaymentMethods } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { paymentKeys } from "@/lib/query-keys/account-keys";

/** Not optimistic: a method leaves the cached list only once the API has removed it. */
export function useSavedPaymentMethods() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const key = paymentKeys.methods(user?.id ?? "");
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("payments.methods", { signal }),
    enabled: Boolean(user),
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("payments.removeMethod", { params: { id } }),
    onSuccess: (_, id) =>
      queryClient.setQueryData(key, (old: SavedPaymentMethods | undefined) =>
        old ? { methods: old.methods.filter((method) => method.id !== id) } : old,
      ),
  });
  return { query, remove };
}
