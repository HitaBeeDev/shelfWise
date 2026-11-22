"use client";

import { useQuery } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { endpoint } from "@/lib/api";
import { seriesKeys } from "@/lib/query-keys";

/**
 * Which volumes of this series the signed-in reader bought (CHECKLIST 25.5): one query
 * shared by the note at the top, the marks on the cards and "Buy all volumes". Signed
 * out: nothing owned, nothing asked.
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
