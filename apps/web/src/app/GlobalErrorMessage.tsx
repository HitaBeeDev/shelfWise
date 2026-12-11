"use client";

import { useT } from "@/i18n/client/use-t";

export function GlobalErrorMessage({ retry }: { retry: () => void }) {
  const t = useT();
  return (
    <>
      <title>{`${t("globalError.title")} · Shelfwise`}</title>
      <div role="alert" className="grid max-w-md gap-3 text-center">
        <h1 className="font-serif text-3xl">{t("globalError.title")}</h1>
        <p className="text-ink-muted">{t("globalError.body")}</p>
        <button
          type="button"
          onClick={retry}
          className="mx-auto h-10 rounded-sm bg-accent px-4 text-sm font-medium text-accent-ink hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("common.tryAgain")}
        </button>
      </div>
    </>
  );
}
