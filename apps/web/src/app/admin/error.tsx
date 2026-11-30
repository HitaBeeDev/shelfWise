"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client";

/** Route-level boundary for the admin (the shop has its own in [lang]/error.tsx). */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20">
      <ErrorState error={error} title={t("routeError.title")} onRetry={retry} />
    </main>
  );
}
