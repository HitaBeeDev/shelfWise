"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";

export function useNotifyChange(slug: string, title: string, key: QueryKey) {
  const router = useLocalizedRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();

  return useMutation({
    mutationFn: (subscribe: boolean) =>
      endpoint(subscribe ? "books.notifyMe" : "books.cancelNotifyMe", { params: { slug } }),
    onSuccess: (_, subscribe) => {
      queryClient.setQueryData(key, { subscribed: subscribe });
      toast({
        title: t(subscribe ? "notify.subscribed" : "notify.unsubscribed"),
        description: title,
        variant: "success",
      });
    },
    onError: (error) => {
      // Back in stock while the page was open, so show the real page.
      if (error instanceof ApiError && error.statusCode === 409) {
        toast({ title: t("notify.back"), description: title, variant: "success" });
        router.refresh();
        return;
      }
      toast({
        title: t("common.didntWork"),
        description:
          error instanceof ApiError ? localize(error.message) : t("common.pleaseTryAgain"),
        variant: "error",
      });
    },
  });
}
