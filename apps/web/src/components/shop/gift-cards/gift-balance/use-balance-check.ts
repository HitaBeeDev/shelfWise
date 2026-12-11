"use client";

import { type GiftCardBalance, giftCardCodeSchema } from "@shelfwise/shared";
import { useState } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";

/**
 * Rate-limited on the server like a login: a code is a bearer secret, so guessing must
 * stay slow.
 */
export function useBalanceCheck() {
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState<GiftCardBalance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

  const check = async (code: string) => {
    const parsed = giftCardCodeSchema.safeParse(code);
    setBalance(null);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      return setError(message ? localize(message) : t("giftBalance.invalid"));
    }
    setBusy(true);
    setError(null);
    try {
      setBalance(await endpoint("giftCards.balance", { body: { code: parsed.data } }));
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("giftBalance.failed"));
    } finally {
      setBusy(false);
    }
  };

  return { busy, balance, error, check };
}
