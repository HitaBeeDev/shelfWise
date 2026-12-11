"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { bookshelfKeys } from "@/lib/query-keys/account-keys";

export function useShelfBook(productId: string) {
  const { user } = useUser();
  const userId = user?.id ?? "";
  return useQuery({
    queryKey: bookshelfKeys.book(userId, productId),
    queryFn: ({ signal }) => endpoint("account.bookshelfBook", { params: { productId }, signal }),
    enabled: userId !== "",
    staleTime: 60_000,
  });
}
