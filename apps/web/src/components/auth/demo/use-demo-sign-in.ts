"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";

import { useAuth } from "@/components/providers/auth/use-auth";
import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { endpoint } from "@/lib/api/endpoint";
import { routes } from "@/lib/routes";

export function useDemoSignIn() {
  const { signIn } = useAuth();
  const router = useLocalizedRouter();
  // A double click arrives before the pending state renders, and would start two accounts.
  const started = useRef(false);
  const demo = useMutation({
    mutationFn: () => endpoint("auth.demo"),
    onSuccess: (result) => {
      signIn(result);
      router.replace(routes.account());
    },
    onError: () => {
      started.current = false;
    },
  });
  return {
    start: () => {
      if (started.current) return;
      started.current = true;
      demo.mutate();
    },
    // Until the account page replaces this one.
    busy: demo.isPending || demo.isSuccess,
    error: demo.error,
  };
}
