"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/Toast";
import { useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { clearDismissed } from "@/lib/dismissed";
import { personalKeys } from "@/lib/query-keys";
import { clearRecentlyViewed } from "@/lib/recently-viewed";

export function useDeleteHistory(onDeleted: () => void) {
  const t = useT();
  const toast = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await Promise.all([
        endpoint("account.clearRecentlyViewed"),
        endpoint("account.clearDismissals"),
      ]);
      // Anything left in this browser from before signing in goes too.
      clearRecentlyViewed();
      clearDismissed();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: personalKeys.all });
      onDeleted();
      toast({ title: t("data.deleted"), variant: "success" });
    },
  });
}
