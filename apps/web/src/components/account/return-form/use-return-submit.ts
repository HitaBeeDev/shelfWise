"use client";

import type { ReturnReason } from "@shelfwise/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { useToast } from "@/components/ui/toast/use-toast";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { orderKeys } from "@/lib/query-keys/account-keys";
import { routes } from "@/lib/routes";

import type { Resolution } from "./ResolutionFieldset";

export interface ReturnDraft {
  quantities: Record<string, number>;
  reason: ReturnReason;
  resolution: Resolution;
  description: string;
  photos: string[];
}

/** Eligibility is the server's call; it says why when it can't take the return. */
export function useReturnSubmit(number: string) {
  const router = useLocalizedRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const t = useT();
  const localize = useLocalizeMessage();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (draft: ReturnDraft) => {
    const chosen = Object.entries(draft.quantities).filter(([, q]) => q > 0);
    if (chosen.length === 0) return setError(t("returnForm.pickBook"));
    setBusy(true);
    setError(null);
    try {
      const created = await endpoint("orders.returnCreate", {
        params: { number },
        body: {
          items: chosen.map(([itemId, quantity]) => ({ itemId, quantity })),
          reason: draft.reason,
          resolution: draft.resolution,
          description: draft.description || undefined,
          photos: draft.photos,
        },
      });
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(number) });
      toast({
        title: t("returnForm.accepted", { number: created.number }),
        description: t(created.needsLabel ? "returnForm.labelOnPage" : "returnForm.nothingBack"),
      });
      router.push(routes.accountOrder(number));
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("returnForm.failed"));
    } finally {
      setBusy(false);
    }
  };

  return { error, setError, busy, submit };
}
