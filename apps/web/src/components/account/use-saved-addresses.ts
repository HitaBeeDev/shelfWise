"use client";

import type { SavedAddressInput, SavedAddressUpdate } from "@shelfwise/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { addressKeys } from "@/lib/query-keys/account-keys";

/**
 * Shared by Account → Addresses and checkout's picker. Mutation errors are the caller's to
 * show, so forms can put them on fields.
 */
export function useSavedAddresses() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  const key = addressKeys.mine(userId);
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => endpoint("account.addresses", { signal }),
    enabled: userId !== "",
    staleTime: 5 * 60_000,
  });
  const add = useMutation({
    mutationFn: (body: SavedAddressInput) => endpoint("account.addressAdd", { body }),
    onSettled: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: SavedAddressUpdate }) =>
      endpoint("account.addressUpdate", { params: { id }, body }),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => endpoint("account.addressDelete", { params: { id } }),
    onSettled: refresh,
  });

  return {
    signedIn: userId !== "",
    query,
    addresses: query.data?.addresses ?? [],
    add,
    update,
    remove,
  };
}
