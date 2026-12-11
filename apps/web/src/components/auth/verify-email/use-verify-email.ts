"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { endpoint } from "@/lib/api/endpoint";
import { ApiError } from "@/lib/api-error";
import { refreshAccessToken } from "@/lib/auth/refresh/refresh-access-token";
import { orderKeys } from "@/lib/query-keys/account-keys";

type State = { kind: "verifying" } | { kind: "done" } | { kind: "failed"; message: string };

/**
 * The token is single-use, so a ref guards against StrictMode's double effect, which would
 * make the second call fail as "already used".
 */
export function useVerifyEmail(token: string) {
  const [state, setState] = useState<State>({ kind: "verifying" });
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
          message: error instanceof ApiError && error.statusCode < 500 ? error.message : "",
        }),
      );
  }, [token, queryClient]);

  return state;
}
