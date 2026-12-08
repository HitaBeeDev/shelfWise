"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useUser } from "@/components/providers/AuthProvider";
import { endpoint } from "@/lib/api";
import { personalKeys } from "@/lib/query-keys";

/**
 * ★ Consent to personalised suggestions (CHECKLIST 25.2), signed-in readers only. Null
 * for guests and while loading. Changing it refetches the homepage's shelves.
 */
export function usePersonalization() {
  const { user } = useUser();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const state = useQuery({
    queryKey: personalKeys.personalization(userId ?? ""),
    queryFn: ({ signal }) => endpoint("account.personalization", { signal }),
    enabled: userId !== null,
  });
  const update = useMutation({
    mutationFn: (enabled: boolean) =>
      endpoint("account.updatePersonalization", { body: { enabled } }),
    onSuccess: (data) => {
      queryClient.setQueryData(personalKeys.personalization(userId ?? ""), data);
      void queryClient.invalidateQueries({ queryKey: [...personalKeys.all, "shelves"] });
    },
  });
  if (!userId || !state.data) return null;
  return {
    ...state.data,
    set: update.mutate,
    /** The same, as a promise: rejects when the API refuses (for a switch that rolls back). */
    setAsync: update.mutateAsync,
    pending: update.isPending,
  };
}
