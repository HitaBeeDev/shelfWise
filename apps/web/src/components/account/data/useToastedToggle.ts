"use client";

import { useSavedToggle } from "@/components/account/settings/use-saved-toggle";
import { useToast } from "@/components/ui/Toast";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { ApiError } from "@/lib/api-error";

export function useToastedToggle(
  saved: boolean,
  save: ((next: boolean) => Promise<unknown>) | null,
) {
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  return useSavedToggle(saved, (next) =>
    save
      ? save(next).catch((e: unknown) => {
          toast({
            title: t("data.saveFailed"),
            description: e instanceof ApiError ? localize(e.message) : undefined,
            variant: "error",
          });
          throw e;
        })
      : Promise.resolve(),
  );
}
