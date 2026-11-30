"use client";

import "./globals.css";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { LocaleProvider, useLangFromUrl, useT } from "@/i18n/client";

/**
 * Last resort when the root layout itself fails. It replaces the whole document, so it
 * can't rely on the layouts' providers or fonts; it uses only the tokens from globals.css.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // No root layout here: the language comes from the URL (/de/… is German).
  const lang = useLangFromUrl();
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={lang}>
      <body className="grid min-h-dvh place-items-center bg-paper p-6 text-ink">
        <LocaleProvider lang={lang}>
          <ErrorMessage retry={retry} />
        </LocaleProvider>
      </body>
    </html>
  );
}

function ErrorMessage({ retry }: { retry: () => void }) {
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
