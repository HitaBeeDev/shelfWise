"use client";

import { WayBack } from "@/components/shop/WayBack";
import { ErrorState } from "@/components/ui/ErrorState";
import { useT } from "@/i18n/client/use-t";
import { useReportError } from "@/lib/use-report-error";

export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useReportError(error);

  return (
    <main className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-16 sm:px-6">
      <div className="mx-auto w-full max-w-xl">
        <ErrorState error={error} title={t("routeError.title")} onRetry={retry} />
      </div>
      <WayBack />
    </main>
  );
}
