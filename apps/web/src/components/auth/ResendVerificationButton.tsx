"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

const COOLDOWN_S = 60;

/** Sends the verification email again, then waits a minute before allowing another. */
export function ResendVerificationButton({ className }: { className?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const t = useT();
  const localize = useLocalizeMessage();

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const resend = async () => {
    setState("sending");
    setError(null);
    try {
      await endpoint("auth.resendVerification");
      setState("sent");
      setWait(COOLDOWN_S);
    } catch (e) {
      setState("error");
      setError(e instanceof ApiError ? localize(e.message) : t("verify.resendFailed"));
    }
  };

  return (
    <div className={className}>
      <Button
        variant="secondary"
        loading={state === "sending"}
        disabled={wait > 0}
        onClick={() => void resend()}
      >
        {wait > 0 ? t("verify.resendIn", { seconds: wait }) : t("verify.resend")}
      </Button>
      <p aria-live="polite" className="mt-2 text-sm text-ink-muted">
        {state === "sent" && t("verify.resent")}
        {state === "error" && <span className="text-danger">{error}</span>}
      </p>
    </div>
  );
}
