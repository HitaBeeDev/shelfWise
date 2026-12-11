"use client";

import { useT } from "@/i18n/client/use-t";

interface OverlayStatusProps {
  loading: boolean;
  noMatch: boolean;
  failed: boolean;
  onRetry: () => void;
}

export function OverlayStatus({ loading, noMatch, failed, onRetry }: OverlayStatusProps) {
  const t = useT();
  return (
    <>
      {loading && (
        <p
          role="status"
          className="flex items-center gap-3 px-3 py-4 text-sm text-ink-muted transition-opacity delay-150 duration-(--motion-hover) ease-page starting:opacity-0"
        >
          <span aria-hidden className="h-0.5 w-6 bg-vermilion" />
          {t("search.overlay.loading")}
        </p>
      )}
      {noMatch && (
        <p
          role="status"
          className="px-3 py-4 font-editorial text-[1.0625rem] leading-snug text-pretty italic"
        >
          {t("search.overlay.empty")}
        </p>
      )}
      {failed && (
        <div role="alert" className="grid gap-2 px-3 py-4 text-sm">
          <p className="font-editorial text-[1.0625rem] leading-snug text-pretty italic">
            {t("search.overlay.error")}
          </p>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onRetry}
            className="justify-self-start text-xs font-bold uppercase underline decoration-vermilion decoration-2 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {t("search.overlay.retry")}
          </button>
        </div>
      )}
    </>
  );
}
