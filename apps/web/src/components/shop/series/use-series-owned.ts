"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/auth/use-user";
import { endpoint } from "@/lib/api/endpoint";
import { seriesKeys } from "@/lib/query-keys/catalog-keys";

/**
 * One query shared by the note, the card marks and "Buy all volumes".
 */
export function useSeriesOwned(slug: string) {
  const { user } = useUser();
  const owned = useQuery({
    queryKey: seriesKeys.owned(user?.id ?? "", slug),
    queryFn: ({ signal }) => endpoint("series.owned", { params: { slug }, signal }),
    enabled: user !== null,
    staleTime: 5 * 60_000,
  });
  return {
    positions: new Set(owned.data?.positions ?? []),
    workIds: new Set(owned.data?.workIds ?? []),
    ready: user === null || owned.isSuccess,
  };
}
