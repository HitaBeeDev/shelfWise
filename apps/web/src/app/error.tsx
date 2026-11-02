"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { ErrorState } from "@/components/ui/ErrorState";

/** Route-level boundary. Shop and admin route groups add their own in Phases 4 and 5. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20">
      <ErrorState error={error} title="This page couldn't load" onRetry={retry} />
    </main>
  );
}
