"use client";

import type { DemoPaymentInput } from "@shelfwise/shared";
import { useState } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { ApiError } from "@/lib/api-error";

import type { DemoPaymentProps } from "./DemoPayment.types";

/** The server decides the outcome; a 3-D Secure request keeps the payment for the answer. */
export function usePaymentSend({
  confirm,
  onSucceeded,
}: Pick<DemoPaymentProps, "confirm" | "onSucceeded">) {
  const t = useT();
  const localize = useLocalizeMessage();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<DemoPaymentInput | null>(null);

  const send = async (payment: DemoPaymentInput) => {
    setBusy(true);
    setMessage(null);
    try {
      const answer = await confirm(payment);
      if (answer.status === "succeeded") return onSucceeded();
      if (answer.status === "requires_action") return setChallenge(payment);
      setMessage(answer.message ? localize(answer.message) : t("pay.failed"));
    } catch (error) {
      setMessage(error instanceof ApiError ? localize(error.message) : t("pay.couldntComplete"));
    } finally {
      setBusy(false);
    }
  };

  return { message, busy, challenge, setChallenge, send };
}
