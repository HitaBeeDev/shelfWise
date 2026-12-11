"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";

import { useLocalizeHref } from "./use-localize-href";

/** `router.push` / `router.replace` that stay in the current language. */
export function useLocalizedRouter() {
  const router = useRouter();
  const localize = useLocalizeHref();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(localize(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(localize(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        router.prefetch(localize(href), options),
    }),
    [router, localize],
  );
}
