"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { buttonClasses } from "@/components/ui/Button";
import { Link, useLocalizeMessage, useT } from "@/i18n/client";
import { endpoint } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { orderKeys } from "@/lib/query-keys";
import { routes } from "@/lib/routes";

import { AuthCard } from "./AuthCard";
import { ResendVerificationButton } from "./ResendVerificationButton";

type State = { kind: "verifying" } | { kind: "done" } | { kind: "failed"; message: string };

/**
 * Opened from the emailed link: confirms the email right away. The token is single-use,
 * so it's sent exactly once (a ref guards against StrictMode's double effect, which would
 * make the second call fail as "already used").
 */
export function VerifyEmailToken({ token }: { token: string }) {
  const [state, setState] = useState<State>({ kind: "verifying" });
  const { user } = useUser();
  const queryClient = useQueryClient();
  const sent = useRef(false);
  const t = useT();
  const localize = useLocalizeMessage();

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    endpoint("auth.verifyEmail", { body: { token } })
      .then(async () => {
        // A signed-in user gets a fresh session showing the confirmed email, and their
        // guest orders (now linked to the account) appear.
        await refreshAccessToken();
        void queryClient.invalidateQueries({ queryKey: orderKeys.all });
        setState({ kind: "done" });
      })
      .catch((error: unknown) =>
        setState({
          kind: "failed",
          message: error instanceof ApiError && error.statusCode < 500 ? error.message : "",
        }),
      );
  }, [token, queryClient]);

  if (state.kind === "verifying") {
    return (
      <AuthCard title={t("verify.confirming")}>
        <p role="status" className="flex items-center gap-3 text-sm text-ink-muted">
          <span
            aria-hidden
            className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
          {t("verify.moment")}
        </p>
      </AuthCard>
    );
  }

  if (state.kind === "done") {
    return (
      <AuthCard title={t("verify.done")} description={t("verify.thanks")}>
        <p role="status" className="text-sm text-ink-muted">
          {t("verify.guestOrders")}
        </p>
        <Link
          href={user ? routes.accountOrders() : routes.signIn(routes.accountOrders())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {user ? t("verify.seeOrders") : t("common.signIn")}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={t("verify.didntWork")}
      description={state.message ? localize(state.message) : t("verify.failedGeneric")}
    >
      {user ? (
        <ResendVerificationButton />
      ) : (
        <Link
          href={routes.signIn(routes.verifyEmail())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {t("verify.signInForLink")}
        </Link>
      )}
    </AuthCard>
  );
}
