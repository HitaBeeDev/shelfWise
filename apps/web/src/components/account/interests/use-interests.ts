"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { personalKeys } from "@/lib/query-keys/account-keys";
import { genreKeys } from "@/lib/query-keys/catalog-keys";

export function useInterests(userId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const tree = useQuery({
    queryKey: genreKeys.all,
    queryFn: ({ signal }) => endpoint("genres.tree", { signal }),
  });
  const saved = useQuery({
    queryKey: personalKeys.interests(userId),
    queryFn: ({ signal }) => endpoint("account.interests", { signal }),
  });
  // Local edits until saved; null means "same as saved".
  const [draft, setDraft] = useState<string[] | null>(null);
  const save = useMutation({
    mutationFn: (genreIds: string[]) => endpoint("account.updateInterests", { body: { genreIds } }),
    onSuccess: (data) => {
      queryClient.setQueryData(personalKeys.interests(userId), data);
      void queryClient.invalidateQueries({ queryKey: [...personalKeys.all, "shelves"] });
      setDraft(null);
      toast({ title: t("interests.saved"), variant: "success" });
    },
  });
  return { tree, saved, draft, setDraft, save };
}
