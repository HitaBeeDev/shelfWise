"use client";

import type { SavedPaymentMethod } from "@shelfwise/shared";
import { useState } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

/** `method` outlives `open` so the dialog keeps its content while it animates out. */
export function useMethodRemoval(removeMethod: (id: string) => Promise<unknown>) {
  const t = useT();
  const localize = useLocalizeMessage();
  const [target, setTarget] = useState<{ open: boolean; method: SavedPaymentMethod | null }>({
    open: false,
    method: null,
  });
  const [failure, setFailure] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const close = () => setTarget((current) => ({ ...current, open: false }));

  return {
    ...target,
    failure,
    announcement,
    close,
    request: (method: SavedPaymentMethod) => {
      setFailure(null);
      setTarget({ open: true, method });
    },
    confirm: async () => {
      if (!target.method) return;
      setFailure(null);
      try {
        await removeMethod(target.method.id);
        close();
        setAnnouncement(t("methods.removed"));
      } catch (error) {
        setFailure(error instanceof Error ? localize(error.message) : t("methods.removeFailed"));
      }
    },
  };
}
