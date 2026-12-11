"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { clearDismissed } from "@/lib/dismissed/clear-dismissed";
import { personalKeys } from "@/lib/query-keys/account-keys";
import { clearRecentlyViewed } from "@/lib/recently-viewed/clear-recently-viewed";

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
