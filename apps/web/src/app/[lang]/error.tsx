"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { WayBack } from "@/components/shop/WayBack";
import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client";

/** Route-level boundary for the shop (the admin has its own in admin/error.tsx). */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-16 sm:px-6">
      <div className="mx-auto w-full max-w-xl">
        <ErrorState error={error} title={t("routeError.title")} onRetry={retry} />
      </div>
      <WayBack />
    </main>
  );
}
