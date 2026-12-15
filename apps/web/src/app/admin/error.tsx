"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";
import { useReportError } from "@/lib/use-report-error";

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useReportError(error);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20">
      <ErrorState error={error} title={t("routeError.title")} onRetry={retry} />
    </main>
  );
}
