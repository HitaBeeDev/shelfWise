"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useUser } from "@/components/providers/AuthProvider";
import { buttonClasses } from "@/components/ui/Button";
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
          message:
            error instanceof ApiError && error.statusCode < 500
              ? error.message
              : "We couldn't confirm your email just now. Please try the link again.",
        }),
      );
  }, [token, queryClient]);

  if (state.kind === "verifying") {
    return (
      <AuthCard title="Confirming your email…">
        <p role="status" className="flex items-center gap-3 text-sm text-ink-muted">
          <span
            aria-hidden
            className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
          One moment.
        </p>
      </AuthCard>
    );
  }

  if (state.kind === "done") {
    return (
      <AuthCard title="Email confirmed" description="Thanks! Your account is all set.">
        <p role="status" className="text-sm text-ink-muted">
          Orders you placed as a guest with this email are now in your account.
        </p>
        <Link
          href={user ? routes.accountOrders() : routes.signIn(routes.accountOrders())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          {user ? "See my orders" : "Sign in"}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="This link didn't work" description={state.message}>
      {user ? (
        <ResendVerificationButton />
      ) : (
        <Link
          href={routes.signIn(routes.verifyEmail())}
          className={buttonClasses({ size: "lg", className: "w-full" })}
        >
          Sign in to get a new link
        </Link>
      )}
    </AuthCard>
  );
}
