"use client";

import { useT } from "@/i18n/client/use-t";

export function LibraryError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div className="grid content-start gap-4">
      <h2 id="ed-library-title" className="font-editorial text-[2.5rem] leading-none italic">
        {t("edition.library.errorTitle")}
      </h2>
      <p className="max-w-sm text-[#f3f0e7]/75">{t("edition.loadError")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="justify-self-start border-b-2 border-current pb-0.5 text-sm font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
      >
        {t("edition.retry")}
      </button>
    </div>
  );
}
