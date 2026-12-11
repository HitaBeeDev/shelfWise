"use client";

import { useT } from "@/i18n/client/use-t";

export function CreditError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div className="grid gap-2">
      <p className="font-editorial text-2xl leading-tight italic">{t("edition.credit.error")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="justify-self-start border-b-2 border-current pb-0.5 text-xs font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
      >
        {t("edition.retry")}
      </button>
    </div>
  );
}
