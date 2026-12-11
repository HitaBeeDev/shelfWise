"use client";

import type { SupportRequest } from "@shelfwise/shared";
import { useEffect, useRef, useState } from "react";

import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { reducedMotion } from "@/lib/motion";

import type { supportBody } from "./support-body";

/** The form fades out (120ms) before the confirmation takes its place. */
export function useContactSubmission() {
  const t = useT();
  const localize = useLocalizeMessage();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<SupportRequest | null>(null);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const send = async (body: ReturnType<typeof supportBody>) => {
    setBusy(true);
    setError(null);
    try {
      const request = await endpoint("support.create", { body });
      // Only once the API has saved it.
      setSent(request);
      setLeaving(true);
      leaveTimer.current = setTimeout(() => setLeaving(false), reducedMotion() ? 0 : 120);
    } catch (e) {
      setError(e instanceof ApiError ? localize(e.message) : t("contact.failed"));
    } finally {
      setBusy(false);
    }
  };

  return { error, setError, busy, sent, leaving, send, reset: () => setSent(null) };
}
