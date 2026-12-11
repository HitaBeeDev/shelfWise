"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { cartKeys } from "@/lib/query-keys/account-keys";

/**
 * The server cart (guest or signed-in): TanStack Query's copy is always the server's
 * answer, never optimistic. The UI reads the Zustand store instead (`useCartView`).
 */
export function useCart() {
  const { status } = useUser();
  return useQuery({
    queryKey: cartKeys.all,
    queryFn: ({ signal }) => endpoint("cart.get", { signal }),
    staleTime: 30_000,
    // Wait for the silent refresh: asking before it finishes would fetch (and create) an
    // empty guest cart for a signed-in user.
    enabled: status !== "loading",
  });
}
