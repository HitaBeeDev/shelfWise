"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";

export function useResetDemo(onDone: () => void) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  return useMutation({
    mutationFn: () => endpoint("auth.resetDemo"),
    onSuccess: async () => {
      // The session carries the visitor's name, which the reset restored too.
      await refreshAccessToken();
      onDone();
      toast({ title: t("demoReset.done") });
      void queryClient.resetQueries();
    },
  });
}
